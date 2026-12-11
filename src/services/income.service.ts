import type { Prisma } from '@prisma/client';
import { incomeRepository, type IncomeRecord } from '@/repositories/income.repository';
import { CreateIncomeInput, UpdateIncomeInput } from '@/dtos/income.dto';
import { planRecurringInstances } from '@/lib/recurring';
import { NotFoundError } from '@/lib/errors';
import { accessWhere, scopeWhere, type Ctx, type HouseholdCtx, type Scope } from '@/lib/scope';
import { splitAmount, toShareAmounts, type ShareAmount } from '@/lib/split';
import { shareFlows } from '@/lib/debt';
import { sharingService } from '@/services/sharing.service';

type SavedIncome = {
  id: string;
  userId: string;
  householdId: string | null;
  settled: boolean;
  isRecurring: boolean;
  currency: IncomeRecord['currency'];
  date: Date;
};

/** Writes the split and, if loaded as settled, its settlements. */
async function writeSharing(
  income: SavedIncome,
  shares: ShareAmount[],
  db: Prisma.TransactionClient
) {
  await incomeRepository.replaceShares(income.id, shares, db);
  await sharingService.replaceSettlements(
    { incomeId: income.id },
    income,
    shareFlows.income(income.userId, income.currency, shares),
    db
  );
}

export const incomeService = {
  async list(scope: Scope, ctx: Ctx, filters: { from?: Date; to?: Date } = {}) {
    return incomeRepository.findMany(scopeWhere(scope, ctx), filters);
  },

  async listTemplates(scope: Scope, ctx: Ctx) {
    return incomeRepository.findAllTemplates(scopeWhere(scope, ctx));
  },

  async getById(id: string, ctx: Ctx) {
    const income = await incomeRepository.findById(id, accessWhere(ctx));
    if (!income) throw new NotFoundError('Ingreso no encontrado');
    return income;
  },

  async create(input: CreateIncomeInput, ctx: HouseholdCtx) {
    const { shared, split, settled, ...data } = input;
    const shares = shared
      ? splitAmount(data.amount, await sharingService.resolveSplit(ctx.householdId, split))
      : [];

    return incomeRepository.transaction(async (db) => {
      const income = await incomeRepository.create(
        {
          ...data,
          householdId: shared ? ctx.householdId : null,
          userId: ctx.userId,
          settled: shared && settled,
        },
        db
      );
      await writeSharing(income, shares, db);
      return income;
    });
  },

  async update(id: string, input: UpdateIncomeInput, ctx: HouseholdCtx) {
    const current = await this.getById(id, ctx);
    const { shared: sharedInput, split, settled, ...data } = input;
    sharingService.assertCanChangeScope(current, sharedInput, ctx.userId);

    const shared = sharedInput ?? current.householdId !== null;
    const amount = data.amount ?? current.amount.toString();
    const shares = shared
      ? splitAmount(amount, await sharingService.splitFor(ctx.householdId, split, current.shares))
      : [];

    return incomeRepository.transaction(async (db) => {
      const income = await incomeRepository.update(
        id,
        accessWhere(ctx),
        {
          ...data,
          householdId: shared ? (current.householdId ?? ctx.householdId) : null,
          settled: shared && (settled ?? current.settled),
        },
        db
      );
      await writeSharing(income, shares, db);
      return income;
    });
  },

  async stopRecurring(id: string, ctx: HouseholdCtx) {
    return this.update(id, { recurringActive: false }, ctx);
  },

  async resumeRecurring(id: string, ctx: HouseholdCtx) {
    return this.update(id, { recurringActive: true }, ctx);
  },

  async delete(id: string, ctx: Ctx) {
    await this.getById(id, ctx);
    return incomeRepository.delete(id, accessWhere(ctx));
  },

  /** Creates this month's instances of the shared templates and the user's personal ones. */
  async syncRecurringIncomes(ctx: Ctx) {
    const templates = await incomeRepository.findActiveTemplates(accessWhere(ctx));
    if (templates.length === 0) return;

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();

    const existing = await incomeRepository.findInstancesForMonth(
      templates.map((t) => t.id),
      year,
      month
    );
    const existingIds = new Set(existing.map((i) => i.recurringSourceId));

    const planned = planRecurringInstances(templates, existingIds, year, month);
    if (planned.length === 0) return;

    const byId = new Map(templates.map((t) => [t.id, t]));
    await incomeRepository.transaction(async (db) => {
      const created = await incomeRepository.createRecurringInstances(
        planned.map(({ template, date, period }) => ({
          amount: template.amount.toString(),
          currency: template.currency,
          description: template.description,
          date,
          householdId: template.householdId,
          userId: template.userId,
          settled: template.settled,
          recurringSourceId: template.id,
          recurringPeriod: period,
        })),
        db
      );
      // Same amount as the template, so its shares are reused as they are
      for (const instance of created) {
        const template = byId.get(instance.recurringSourceId ?? '');
        if (!template?.householdId) continue;
        await writeSharing(instance, toShareAmounts(template.shares), db);
      }
    });
  },
};
