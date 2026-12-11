import Decimal from 'decimal.js';
import { accessWhere, type HouseholdCtx } from '@/lib/scope';
import { Prisma } from '@prisma/client';
import { invoiceRepository, type InvoiceRecord } from '@/repositories/invoice.repository';
import { clientService } from '@/services/client.service';
import {
  partySchema,
  type CreateInvoiceInput,
  type CreatePaymentInput,
  type UpdateInvoiceInput,
} from '@/dtos/invoice.dto';
import { ConflictError, NotFoundError } from '@/lib/errors';
import { invoiceState, invoiceTotals, lineAmount, nextNumber, numberPrefix } from '@/lib/invoice';
import { planRecurringInstances } from '@/lib/recurring';
import type { Invoice } from '@/types/invoice';

const MAX_NUMBER_ATTEMPTS = 5;

const isUniqueError = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/** Shape returned by the API: computed totals and status. */
export function toInvoice(record: InvoiceRecord, today = new Date()): Invoice {
  const { total, paid, balance } = invoiceTotals(record.lines, record.payments);
  const issuer = record.issuerSnapshot ?? record.user.issuerProfile;
  return {
    id: record.id,
    number: record.number,
    state: invoiceState({ status: record.status, total, paid, dueDate: record.dueDate, today }),
    currency: record.currency,
    date: record.date.toISOString(),
    dueDate: record.dueDate.toISOString(),
    isRecurring: record.isRecurring,
    recurringDay: record.recurringDay,
    recurringActive: record.recurringActive,
    user: { id: record.user.id, name: record.user.name },
    clientId: record.clientId,
    client: partySchema.parse(record.clientSnapshot ?? record.client),
    issuer: issuer ? partySchema.parse(issuer) : null,
    lines: record.lines.map((line) => ({
      id: line.id,
      description: line.description,
      quantity: line.quantity.toString(),
      rate: line.rate.toString(),
      amount: lineAmount(line).toFixed(2),
    })),
    payments: record.payments.map((p) => ({
      id: p.id,
      amount: p.amount.toString(),
      date: p.date.toISOString(),
      incomeId: p.incomeId,
      incomeCreated: p.incomeCreated,
    })),
    total: total.toFixed(2),
    paid: paid.toFixed(2),
    balance: balance.toFixed(2),
  };
}

/** An archived client is only allowed if the invoice already had it. */
async function checkClient(clientId: string, householdId: string, currentClientId?: string) {
  const client = await clientService.getById(clientId, householdId);
  if (client.archivedAt && clientId !== currentClientId) {
    throw new ConflictError('El cliente está archivado');
  }
}

/** Runs `fn` with the invoice locked, so concurrent requests don't overwrite each other. */
function withLock<T>(
  id: string,
  householdId: string,
  fn: (db: Prisma.TransactionClient, record: InvoiceRecord) => Promise<T>
) {
  return invoiceRepository.transaction(async (db) => {
    await invoiceRepository.lock(id, householdId, db);
    const record = await invoiceRepository.findById(id, householdId, db);
    if (!record) throw new NotFoundError('Factura no encontrada');
    return fn(db, record);
  });
}

/** Duplicate number when saving a draft. */
async function checkNumber<T>(save: () => Promise<T>): Promise<T> {
  try {
    return await save();
  } catch (e) {
    if (isUniqueError(e)) throw new ConflictError('Ese número de factura ya existe');
    throw e;
  }
}

async function suggestNumber(userId: string, date: Date, db?: Prisma.TransactionClient) {
  const prefix = numberPrefix(date);
  const used = await invoiceRepository.findNumbers(userId, prefix, db);
  return nextNumber(
    prefix,
    used.map((u) => u.number)
  );
}

function requireDraft(record: InvoiceRecord) {
  if (record.status !== 'DRAFT') throw new ConflictError('Solo se puede con borradores');
}

export const invoiceService = {
  async list(householdId: string) {
    await this.syncRecurring(householdId);
    const records = await invoiceRepository.findByHousehold(householdId, false);
    return records.map((r) => toInvoice(r));
  },

  async listTemplates(householdId: string) {
    const records = await invoiceRepository.findByHousehold(householdId, true);
    return records.map((r) => toInvoice(r));
  },

  async getById(id: string, householdId: string) {
    const record = await invoiceRepository.findById(id, householdId);
    if (!record) throw new NotFoundError('Factura no encontrada');
    return toInvoice(record);
  },

  async create(input: CreateInvoiceInput, householdId: string, userId: string) {
    await checkClient(input.clientId, householdId);
    const recurringDay = input.isRecurring ? input.recurringDay : null;
    const number = input.isRecurring ? null : input.number;
    return checkNumber(async () =>
      toInvoice(
        await invoiceRepository.create({ ...input, number, recurringDay, householdId, userId })
      )
    );
  },

  /** Number it would get on issue. The counter belongs to the issuer: whoever created the invoice. */
  async getNextNumber(
    date: Date,
    invoiceId: string | undefined,
    householdId: string,
    userId: string
  ) {
    const issuerId = invoiceId ? (await this.getById(invoiceId, householdId)).user.id : userId;
    return suggestNumber(issuerId, date);
  },

  async update(id: string, input: UpdateInvoiceInput, householdId: string) {
    const current = await this.getById(id, householdId);
    await checkClient(input.clientId, householdId, current.clientId);
    return checkNumber(() =>
      withLock(id, householdId, async (db, record) => {
        requireDraft(record);
        const { recurringDay, ...data } = input;
        return toInvoice(
          await invoiceRepository.update(
            id,
            householdId,
            {
              ...data,
              number: record.isRecurring ? null : data.number,
              ...(record.isRecurring && recurringDay && { recurringDay }),
            },
            db
          )
        );
      })
    );
  },

  async delete(id: string, householdId: string) {
    await withLock(id, householdId, (db, record) => {
      requireDraft(record);
      return invoiceRepository.delete(id, householdId, db);
    });
  },

  /** Assigns a number if missing and freezes the issuer and client data. */
  async issue(id: string, householdId: string) {
    for (let attempt = 1; ; attempt++) {
      try {
        return await withLock(id, householdId, async (db, record) => {
          requireDraft(record);
          if (record.isRecurring) throw new ConflictError('Una factura mensual no se emite');
          const issuer = record.user.issuerProfile;
          if (!issuer) throw new ConflictError('Faltan los datos de quien emite la factura');

          return toInvoice(
            await invoiceRepository.update(
              id,
              householdId,
              {
                status: 'ISSUED',
                number: record.number ?? (await suggestNumber(record.userId, record.date, db)),
                issuerSnapshot: partySchema.parse(issuer),
                clientSnapshot: partySchema.parse(record.client),
              },
              db
            )
          );
        });
      } catch (e) {
        // Another issue took the same number: retry with the next one.
        if (!isUniqueError(e)) throw e;
        if (attempt === MAX_NUMBER_ATTEMPTS) {
          throw new ConflictError('No se pudo asignar el número. Probá de nuevo');
        }
      }
    }
  },

  async cancel(id: string, householdId: string) {
    return withLock(id, householdId, async (db, record) => {
      if (record.status !== 'ISSUED') throw new ConflictError('Solo se anulan facturas emitidas');
      if (record.payments.length > 0) {
        throw new ConflictError('Tiene pagos: borralos antes de anularla');
      }
      return toInvoice(
        await invoiceRepository.update(id, householdId, { status: 'CANCELLED' }, db)
      );
    });
  },

  /** New draft dated today with the same payment term. The issuer is whoever duplicates it. */
  async duplicate(id: string, householdId: string, userId: string, today: Date) {
    const source = await this.getById(id, householdId);
    await checkClient(source.clientId, householdId);
    const term = new Date(source.dueDate).getTime() - new Date(source.date).getTime();
    return toInvoice(
      await invoiceRepository.create({
        clientId: source.clientId,
        currency: source.currency,
        date: today,
        dueDate: new Date(today.getTime() + term),
        lines: source.lines,
        householdId,
        userId,
      })
    );
  },

  async setRecurringActive(id: string, active: boolean, householdId: string) {
    const invoice = await this.getById(id, householdId);
    if (!invoice.isRecurring) throw new ConflictError('No es una factura mensual');
    return toInvoice(await invoiceRepository.update(id, householdId, { recurringActive: active }));
  },

  /** Creates the month's drafts. A deleted draft doesn't come back that month. */
  async syncRecurring(householdId: string, today = new Date()) {
    const templates = await invoiceRepository.findActiveTemplates(householdId);
    const year = today.getFullYear();
    const month = today.getMonth();

    for (const { template, date, period } of planRecurringInstances(
      templates,
      new Set(),
      year,
      month
    )) {
      if (template.lastGeneratedPeriod === period) continue;
      await invoiceRepository.transaction(async (db) => {
        const { count } = await invoiceRepository.claimPeriod(template.id, householdId, period, db);
        if (count === 0) return;
        const term = template.dueDate.getTime() - template.date.getTime();
        await invoiceRepository.create(
          {
            clientId: template.clientId,
            currency: template.currency,
            date,
            dueDate: new Date(date.getTime() + term),
            householdId,
            userId: template.userId,
            recurringSourceId: template.id,
            lines: template.lines.map((l) => ({
              description: l.description,
              quantity: l.quantity.toString(),
              rate: l.rate.toString(),
            })),
          },
          db
        );
      });
    }
  },

  async listLinkableIncomes(id: string, ctx: HouseholdCtx) {
    const { currency } = await this.getById(id, ctx.householdId);
    return invoiceRepository.findLinkableIncomes(accessWhere(ctx), currency);
  },

  async addPayment(id: string, input: CreatePaymentInput, ctx: HouseholdCtx) {
    const { householdId } = ctx;
    try {
      return await withLock(id, householdId, async (db, record) => {
        if (record.status !== 'ISSUED') throw new ConflictError('La factura no está emitida');
        const { balance } = invoiceTotals(record.lines, record.payments);
        if (new Decimal(input.amount).gt(balance)) {
          throw new ConflictError('El pago es mayor que lo que falta cobrar');
        }

        let incomeId: string | null = null;
        if (input.incomeMode === 'create') {
          const client = partySchema.parse(record.clientSnapshot ?? record.client);
          const income = await invoiceRepository.createIncome(
            {
              amount: input.amount,
              currency: record.currency,
              description: `${record.number} · ${client.name}`,
              date: input.date,
              userId: record.userId,
            },
            db
          );
          incomeId = income.id;
        } else if (input.incomeMode === 'link') {
          const [income] = await invoiceRepository.findLinkableIncomes(
            accessWhere(ctx),
            record.currency,
            db,
            input.incomeId
          );
          if (!income) throw new NotFoundError('Ingreso no disponible');
          incomeId = income.id;
        }

        await invoiceRepository.createPayment(
          {
            invoiceId: id,
            amount: input.amount,
            date: input.date,
            incomeId,
            incomeCreated: input.incomeMode === 'create',
          },
          db
        );
      });
    } catch (e) {
      if (isUniqueError(e)) throw new ConflictError('Ese ingreso ya está en otro pago');
      throw e;
    }
  },

  /** The income is only deleted if this payment created it and deletion was requested. */
  async deletePayment(id: string, paymentId: string, deleteIncome: boolean, householdId: string) {
    await withLock(id, householdId, async (db, record) => {
      const payment = record.payments.find((p) => p.id === paymentId);
      if (!payment) throw new NotFoundError('Pago no encontrado');
      await invoiceRepository.deletePayment(paymentId, id, db);
      if (deleteIncome && payment.incomeCreated && payment.incomeId) {
        await invoiceRepository.deleteIncome(payment.incomeId, db);
      }
    });
  },
};
