import { Prisma } from '@prisma/client';
import type { Currency } from '@prisma/client';
import { prisma } from '@/lib/prisma';

type Db = Prisma.TransactionClient;

const INCLUDE = {
  client: true,
  user: { select: { id: true, name: true, issuerProfile: true } },
  lines: { orderBy: { position: 'asc' } },
  payments: { orderBy: { date: 'asc' } },
} satisfies Prisma.InvoiceInclude;

export type InvoiceRecord = Prisma.InvoiceGetPayload<{ include: typeof INCLUDE }>;
export type LineData = { description: string; quantity: string; rate: string };

const toLines = (lines: LineData[]) =>
  lines.map(({ description, quantity, rate }, position) => ({
    description,
    quantity,
    rate,
    position,
  }));

export const invoiceRepository = {
  transaction<T>(fn: (db: Db) => Promise<T>) {
    return prisma.$transaction(fn, { timeout: 15_000 });
  },

  /** Locks the row until the end of the transaction. */
  lock(id: string, householdId: string, db: Db) {
    return db.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${id} AND "householdId" = ${householdId} FOR UPDATE`;
  },

  findByHousehold(householdId: string, isRecurring: boolean) {
    return prisma.invoice.findMany({
      where: { householdId, isRecurring },
      include: INCLUDE,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  },

  findById(id: string, householdId: string, db: Db = prisma) {
    return db.invoice.findFirst({ where: { id, householdId }, include: INCLUDE });
  },

  findNumbers(userId: string, prefix: string, db: Db = prisma) {
    return db.invoice.findMany({
      where: { userId, number: { startsWith: prefix } },
      select: { number: true },
    });
  },

  create(
    data: {
      clientId: string;
      number?: string | null;
      currency: Currency;
      date: Date;
      dueDate: Date;
      householdId: string;
      userId: string;
      isRecurring?: boolean;
      recurringDay?: number | null;
      recurringSourceId?: string;
      lines: LineData[];
    },
    db: Db = prisma
  ) {
    return db.invoice.create({
      data: { ...data, lines: { create: toLines(data.lines) } },
      include: INCLUDE,
    });
  },

  update(
    id: string,
    householdId: string,
    { lines, ...data }: Omit<Prisma.InvoiceUncheckedUpdateInput, 'lines'> & { lines?: LineData[] },
    db: Db = prisma
  ) {
    return db.invoice.update({
      where: { id, householdId },
      data: { ...data, ...(lines && { lines: { deleteMany: {}, create: toLines(lines) } }) },
      include: INCLUDE,
    });
  },

  delete(id: string, householdId: string, db: Db) {
    return db.invoice.delete({ where: { id, householdId } });
  },

  findActiveTemplates(householdId: string) {
    return prisma.invoice.findMany({
      where: { householdId, isRecurring: true, recurringActive: true },
      include: INCLUDE,
    });
  },

  /** Marks the month as generated. `count` is 0 if another request already did it. */
  claimPeriod(id: string, householdId: string, period: string, db: Db) {
    return db.invoice.updateMany({
      where: {
        id,
        householdId,
        recurringActive: true,
        OR: [{ lastGeneratedPeriod: null }, { lastGeneratedPeriod: { not: period } }],
      },
      data: { lastGeneratedPeriod: period },
    });
  },

  createPayment(
    data: {
      invoiceId: string;
      amount: string;
      date: Date;
      incomeId: string | null;
      incomeCreated: boolean;
    },
    db: Db
  ) {
    return db.invoicePayment.create({ data });
  },

  deletePayment(id: string, invoiceId: string, db: Db) {
    return db.invoicePayment.delete({ where: { id, invoiceId } });
  },

  createIncome(
    data: {
      amount: string;
      currency: Currency;
      description: string;
      date: Date;
      userId: string;
    },
    db: Db
  ) {
    // Personal income of the issuer: they are the one getting paid
    return db.income.create({ data: { ...data, householdId: null } });
  },

  /** Deletes the income a payment created. The payment comes from the locked invoice. */
  deleteIncome(id: string, db: Db) {
    return db.income.deleteMany({ where: { id } });
  },

  /** Actual incomes in that currency, visible to the user, not linked to another payment. */
  findLinkableIncomes(
    access: Prisma.IncomeWhereInput,
    currency: Currency,
    db: Db = prisma,
    id?: string
  ) {
    return db.income.findMany({
      where: {
        ...access,
        currency,
        isRecurring: false,
        invoicePayment: null,
        ...(id && { id }),
      },
      select: { id: true, amount: true, currency: true, description: true, date: true },
      orderBy: { date: 'desc' },
      take: 50,
    });
  },
};
