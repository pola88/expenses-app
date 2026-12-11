import { Prisma } from '@prisma/client';
import type { Currency } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { recurringPeriod } from '@/lib/recurring';
import type { ShareAmount } from '@/lib/split';

type Db = Prisma.TransactionClient;

const INCLUDE = {
  user: { select: { id: true, name: true } },
  shares: { select: { userId: true, percent: true, amount: true } },
} satisfies Prisma.IncomeInclude;

export type IncomeRecord = Prisma.IncomeGetPayload<{ include: typeof INCLUDE }>;

type IncomeData = {
  amount: string;
  currency: Currency;
  description: string;
  date: Date;
  householdId: string | null;
  userId: string;
  settled: boolean;
};

export const incomeRepository = {
  transaction<T>(fn: (db: Db) => Promise<T>) {
    return prisma.$transaction(fn);
  },

  /** Actual incomes (templates excluded) matching `where` (a scope from `lib/scope`). */
  findMany(where: Prisma.IncomeWhereInput, filters: { from?: Date; to?: Date } = {}) {
    return prisma.income.findMany({
      where: {
        ...where,
        isRecurring: false,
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

  findActiveTemplates(where: Prisma.IncomeWhereInput) {
    return prisma.income.findMany({
      where: { ...where, isRecurring: true, recurringActive: true },
      include: INCLUDE,
      orderBy: { description: 'asc' },
    });
  },

  findAllTemplates(where: Prisma.IncomeWhereInput) {
    return prisma.income.findMany({
      where: { ...where, isRecurring: true },
      include: INCLUDE,
      orderBy: { recurringActive: 'desc' },
    });
  },

  findInstancesForMonth(templateIds: string[], year: number, month: number) {
    const from = new Date(Date.UTC(year, month, 1));
    const to = new Date(Date.UTC(year, month + 1, 1));
    return prisma.income.findMany({
      where: {
        recurringSourceId: { in: templateIds },
        OR: [{ date: { gte: from, lt: to } }, { recurringPeriod: recurringPeriod(year, month) }],
      },
      select: { recurringSourceId: true },
    });
  },

  /** Creates recurring instances; existing ones (same source + period) are skipped. Returns the new ones. */
  createRecurringInstances(
    data: (IncomeData & { recurringSourceId: string; recurringPeriod: string })[],
    db: Db
  ) {
    return db.income.createManyAndReturn({ data, skipDuplicates: true });
  },

  /** Shares of shared incomes of the household where the user owes or is owed. */
  findSharesForDebts(householdId: string, userId: string) {
    return prisma.incomeShare.findMany({
      where: {
        income: { householdId, isRecurring: false },
        OR: [{ userId }, { income: { userId } }],
      },
      select: {
        userId: true,
        amount: true,
        income: { select: { userId: true, currency: true } },
      },
    });
  },

  findById(id: string, where: Prisma.IncomeWhereInput) {
    return prisma.income.findFirst({ where: { ...where, id }, include: INCLUDE });
  },

  create(
    data: IncomeData & { isRecurring: boolean; recurringDay?: number; recurringSourceId?: string },
    db: Db
  ) {
    return db.income.create({ data });
  },

  update(
    id: string,
    where: Prisma.IncomeWhereInput,
    data: Partial<{
      amount: string;
      currency: Currency;
      description: string;
      date: Date;
      isRecurring: boolean;
      recurringDay: number | null;
      recurringActive: boolean;
      householdId: string | null;
      settled: boolean;
    }>,
    db: Db
  ) {
    return db.income.update({ where: { ...where, id }, data });
  },

  /** Replaces the split. Empty for a personal income. */
  async replaceShares(incomeId: string, shares: ShareAmount[], db: Db) {
    await db.incomeShare.deleteMany({ where: { incomeId } });
    if (shares.length > 0) {
      await db.incomeShare.createMany({
        data: shares.map(({ userId, percent, amount }) => ({ incomeId, userId, percent, amount })),
      });
    }
  },

  delete(id: string, where: Prisma.IncomeWhereInput) {
    return prisma.income.delete({ where: { ...where, id } });
  },
};
