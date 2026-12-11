import type { Prisma } from '@prisma/client';
import {
  expenseRepository,
  type ExpenseFilters,
  type ExpenseRecord,
} from '@/repositories/expense.repository';
import { categoryRepository } from '@/repositories/category.repository';
import { CreateExpenseInput, UpdateExpenseInput } from '@/dtos/expense.dto';
import { planRecurringInstances } from '@/lib/recurring';
import { NotFoundError } from '@/lib/errors';
import { accessWhere, scopeWhere, type Ctx, type HouseholdCtx, type Scope } from '@/lib/scope';
import { splitAmount, toShareAmounts, type ShareAmount } from '@/lib/split';
import { shareFlows } from '@/lib/debt';
import { sharingService } from '@/services/sharing.service';

type SavedExpense = {
  id: string;
  userId: string;
  householdId: string | null;
  settled: boolean;
  isRecurring: boolean;
  currency: ExpenseRecord['currency'];
  date: Date;
};

/** Writes the split and, if loaded as settled, its settlements. */
async function writeSharing(
  expense: SavedExpense,
  shares: ShareAmount[],
  db: Prisma.TransactionClient
) {
  await expenseRepository.replaceShares(expense.id, shares, db);
  await sharingService.replaceSettlements(
    { expenseId: expense.id },
    expense,
    shareFlows.expense(expense.userId, expense.currency, shares),
    db
  );
}

async function checkCategory(categoryId: string, householdId: string) {
  const category = await categoryRepository.findById(categoryId, householdId);
  if (!category) throw new NotFoundError('Categoría no encontrada');
}

export const expenseService = {
  async list(scope: Scope, ctx: Ctx, filters: ExpenseFilters = {}) {
    return expenseRepository.findMany(scopeWhere(scope, ctx), filters);
  },

  async listTemplates(scope: Scope, ctx: Ctx) {
    return expenseRepository.findAllTemplates(scopeWhere(scope, ctx));
  },

  async getById(id: string, ctx: Ctx) {
    const expense = await expenseRepository.findById(id, accessWhere(ctx));
    if (!expense) throw new NotFoundError('Gasto no encontrado');
    return expense;
  },

  async create(input: CreateExpenseInput, ctx: HouseholdCtx) {
    const { shared, split, settled, ...data } = input;
    await checkCategory(data.categoryId, ctx.householdId);
    const shares = shared
      ? splitAmount(data.amount, await sharingService.resolveSplit(ctx.householdId, split))
      : [];

    return expenseRepository.transaction(async (db) => {
      const expense = await expenseRepository.create(
        {
          ...data,
          description: data.description ?? '',
          householdId: shared ? ctx.householdId : null,
          userId: ctx.userId,
          settled: shared && settled,
        },
        db
      );
      await writeSharing(expense, shares, db);
      return expense;
    });
  },

  async update(id: string, input: UpdateExpenseInput, ctx: HouseholdCtx) {
    const current = await this.getById(id, ctx);
    const { shared: sharedInput, split, settled, ...data } = input;
    sharingService.assertCanChangeScope(current, sharedInput, ctx.userId);
    if (data.categoryId) await checkCategory(data.categoryId, ctx.householdId);

    const shared = sharedInput ?? current.householdId !== null;
    const amount = data.amount ?? current.amount.toString();
    const shares = shared
      ? splitAmount(amount, await sharingService.splitFor(ctx.householdId, split, current.shares))
      : [];

    return expenseRepository.transaction(async (db) => {
      const expense = await expenseRepository.update(
        id,
        accessWhere(ctx),
        {
          ...data,
          householdId: shared ? (current.householdId ?? ctx.householdId) : null,
          settled: shared && (settled ?? current.settled),
        },
        db
      );
      await writeSharing(expense, shares, db);
      return expense;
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
    return expenseRepository.delete(id, accessWhere(ctx));
  },

  /** Creates this month's instances of the shared templates and the user's personal ones. */
  async syncRecurringExpenses(ctx: Ctx) {
    const templates = await expenseRepository.findActiveTemplates(accessWhere(ctx));
    if (templates.length === 0) return;

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();

    const existing = await expenseRepository.findInstancesForMonth(
      templates.map((t) => t.id),
      year,
      month
    );
    const existingIds = new Set(existing.map((i) => i.recurringSourceId));

    const planned = planRecurringInstances(templates, existingIds, year, month);
    if (planned.length === 0) return;

    const byId = new Map(templates.map((t) => [t.id, t]));
    await expenseRepository.transaction(async (db) => {
      const created = await expenseRepository.createRecurringInstances(
        planned.map(({ template, date, period }) => ({
          amount: template.amount.toString(),
          currency: template.currency,
          description: template.description,
          categoryId: template.categoryId,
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
