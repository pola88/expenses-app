import { Prisma } from '@prisma/client';
import type { Currency } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { recurringPeriod } from '@/lib/recurring';
import type { ShareAmount } from '@/lib/split';

type Db = Prisma.TransactionClient;

export type ExpenseFilters = {
  categoryId?: string;
  currency?: Currency;
  from?: Date;
  to?: Date;
};

const INCLUDE = {
  category: true,
  user: { select: { id: true, name: true } },
  shares: { select: { userId: true, percent: true, amount: true } },
} satisfies Prisma.ExpenseInclude;

export type ExpenseRecord = Prisma.ExpenseGetPayload<{ include: typeof INCLUDE }>;

type ExpenseData = {
  amount: string;
  currency: Currency;
  description: string;
  date: Date;
  categoryId: string;
  householdId: string | null;
  userId: string;
  settled: boolean;
};

export const expenseRepository = {
  transaction<T>(fn: (db: Db) => Promise<T>) {
    return prisma.$transaction(fn);
  },

  /** Actual expenses (templates excluded) matching `where` (a scope from `lib/scope`). */
  findMany(where: Prisma.ExpenseWhereInput, filters: ExpenseFilters = {}) {
    return prisma.expense.findMany({
      where: {
        ...where,
        isRecurring: false,
        ...(filters.categoryId && { categoryId: filters.categoryId }),
        ...(filters.currency && { currency: filters.currency }),
        ...((filters.from || filters.to) && {
          date: {
            ...(filters.from && { gte: filters.from }),
            ...(filters.to && { lte: filters.to }),
          },
        }),
      },
      include: INCLUDE,
      orderBy: { date: 'desc' },
    });
  },

  findActiveTemplates(where: Prisma.ExpenseWhereInput) {
    return prisma.expense.findMany({
      where: { ...where, isRecurring: true, recurringActive: true },
      include: INCLUDE,
      orderBy: { description: 'asc' },
    });
  },

  findAllTemplates(where: Prisma.ExpenseWhereInput) {
    return prisma.expense.findMany({
      where: { ...where, isRecurring: true },
      include: INCLUDE,
      orderBy: { recurringActive: 'desc' },
    });
  },

  findInstancesForMonth(templateIds: string[], year: number, month: number) {
    const from = new Date(Date.UTC(year, month, 1));
    const to = new Date(Date.UTC(year, month + 1, 1));
    return prisma.expense.findMany({
      where: {
        recurringSourceId: { in: templateIds },
        OR: [{ date: { gte: from, lt: to } }, { recurringPeriod: recurringPeriod(year, month) }],
      },
      select: { recurringSourceId: true },
    });
  },

  /** Creates recurring instances; existing ones (same source + period) are skipped. Returns the new ones. */
  createRecurringInstances(
    data: (ExpenseData & { recurringSourceId: string; recurringPeriod: string })[],
    db: Db
  ) {
    return db.expense.createManyAndReturn({ data, skipDuplicates: true });
  },

  /** Shares of shared expenses of the household where the user owes or is owed. */
  findSharesForDebts(householdId: string, userId: string) {
    return prisma.expenseShare.findMany({
      where: {
        expense: { householdId, isRecurring: false },
        OR: [{ userId }, { expense: { userId } }],
      },
      select: {
        userId: true,
        amount: true,
        expense: { select: { userId: true, currency: true } },
      },
    });
  },

  findById(id: string, where: Prisma.ExpenseWhereInput) {
    return prisma.expense.findFirst({ where: { ...where, id }, include: INCLUDE });
  },

  create(
    data: ExpenseData & {
      isRecurring?: boolean;
      recurringDay?: number;
      recurringSourceId?: string;
    },
    db: Db
  ) {
    return db.expense.create({ data });
  },

  update(
    id: string,
    where: Prisma.ExpenseWhereInput,
    data: Partial<{
      amount: string;
      currency: Currency;
      description: string;
      date: Date;
      categoryId: string;
      isRecurring: boolean;
      recurringDay: number | null;
      recurringActive: boolean;
      householdId: string | null;
      settled: boolean;
    }>,
    db: Db
  ) {
    return db.expense.update({ where: { ...where, id }, data });
  },

  /** Replaces the split. Empty for a personal expense. */
  async replaceShares(expenseId: string, shares: ShareAmount[], db: Db) {
    await db.expenseShare.deleteMany({ where: { expenseId } });
    if (shares.length > 0) {
      await db.expenseShare.createMany({
        data: shares.map(({ userId, percent, amount }) => ({ expenseId, userId, percent, amount })),
      });
    }
  },

  delete(id: string, where: Prisma.ExpenseWhereInput) {
    return prisma.expense.delete({ where: { ...where, id } });
  },
};
