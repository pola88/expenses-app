import { Prisma } from '@prisma/client';
import type { Currency } from '@prisma/client';
import { prisma } from '@/lib/prisma';

type Db = Prisma.TransactionClient;

/** Member's part of a shared exchange, on both sides. */
export type ExchangeShareAmount = {
  userId: string;
  percent: string;
  fromAmount: string;
  toAmount: string;
};

const INCLUDE = {
  user: { select: { id: true, name: true } },
  shares: { select: { userId: true, percent: true, fromAmount: true, toAmount: true } },
} satisfies Prisma.CurrencyExchangeInclude;

export type ExchangeRecord = Prisma.CurrencyExchangeGetPayload<{ include: typeof INCLUDE }>;

export const exchangeRepository = {
  transaction<T>(fn: (db: Db) => Promise<T>) {
    return prisma.$transaction(fn);
  },

  /** Exchanges matching `where` (a scope from `lib/scope`). */
  findMany(where: Prisma.CurrencyExchangeWhereInput, filters: { from?: Date; to?: Date } = {}) {
    return prisma.currencyExchange.findMany({
      where: {
        ...where,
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

  /** Shares of shared exchanges of the household where the user owes or is owed. */
  findSharesForDebts(householdId: string, userId: string) {
    return prisma.exchangeShare.findMany({
      where: {
        exchange: { householdId },
        OR: [{ userId }, { exchange: { userId } }],
      },
      select: {
        userId: true,
        fromAmount: true,
        toAmount: true,
        exchange: { select: { userId: true, fromCurrency: true, toCurrency: true } },
      },
    });
  },

  findById(id: string, where: Prisma.CurrencyExchangeWhereInput) {
    return prisma.currencyExchange.findFirst({ where: { ...where, id }, include: INCLUDE });
  },

  create(
    data: {
      fromCurrency: Currency;
      toCurrency: Currency;
      fromAmount: string;
      toAmount: string;
      exchangeRate: string;
      commissionType: string;
      commissionValue: string;
      date: Date;
      householdId: string | null;
      userId: string;
      settled: boolean;
    },
    db: Db
  ) {
    return db.currencyExchange.create({ data });
  },

  async createShares(exchangeId: string, shares: ExchangeShareAmount[], db: Db) {
    if (shares.length > 0) {
      await db.exchangeShare.createMany({ data: shares.map((s) => ({ ...s, exchangeId })) });
    }
  },

  delete(id: string, where: Prisma.CurrencyExchangeWhereInput) {
    return prisma.currencyExchange.delete({ where: { ...where, id } });
  },
};
