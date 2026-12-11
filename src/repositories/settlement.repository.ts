import { Prisma } from '@prisma/client';
import type { Currency } from '@prisma/client';
import { prisma } from '@/lib/prisma';

type Db = Prisma.TransactionClient;

/** The movement a settlement comes from, when it was loaded as settled. */
export type SettlementSource =
  { expenseId: string } | { incomeId: string } | { exchangeId: string };

export type SettlementData = {
  amount: string;
  currency: Currency;
  date: Date;
  householdId: string;
  fromUserId: string;
  toUserId: string;
  createdById: string;
} & Partial<{ expenseId: string; incomeId: string; exchangeId: string }>;

const USER_SELECT = { select: { id: true, name: true } };

export const settlementRepository = {
  /** Settlements of the household where the user pays or receives. */
  findForUser(householdId: string, userId: string, range: { from?: Date; to?: Date } = {}) {
    return prisma.settlement.findMany({
      where: {
        householdId,
        OR: [{ fromUserId: userId }, { toUserId: userId }],
        ...((range.from || range.to) && {
          date: { ...(range.from && { gte: range.from }), ...(range.to && { lte: range.to }) },
        }),
      },
      include: { fromUser: USER_SELECT, toUser: USER_SELECT },
      orderBy: { date: 'desc' },
    });
  },

  findById(id: string, householdId: string) {
    return prisma.settlement.findFirst({ where: { id, householdId } });
  },

  /** Totals per currency the user paid and received, in any household. */
  sumByCurrency(userId: string, range: { from?: Date; to?: Date } = {}) {
    const date =
      range.from || range.to
        ? { date: { ...(range.from && { gte: range.from }), ...(range.to && { lte: range.to }) } }
        : {};
    return Promise.all([
      prisma.settlement.groupBy({
        by: ['currency'],
        where: { fromUserId: userId, ...date },
        _sum: { amount: true },
      }),
      prisma.settlement.groupBy({
        by: ['currency'],
        where: { toUserId: userId, ...date },
        _sum: { amount: true },
      }),
    ]);
  },

  create(data: SettlementData) {
    return prisma.settlement.create({ data });
  },

  createMany(data: SettlementData[], db: Db) {
    return data.length > 0 ? db.settlement.createMany({ data }) : null;
  },

  deleteForMovement(source: SettlementSource, db: Db) {
    return db.settlement.deleteMany({ where: source });
  },

  delete(id: string, householdId: string) {
    return prisma.settlement.delete({ where: { id, householdId } });
  },
};
