import Decimal from 'decimal.js';
import type { Currency } from '@prisma/client';

/** `fromUserId` owes `amount` to `toUserId`. */
export type DebtFlow = { fromUserId: string; toUserId: string; currency: Currency; amount: string };

type Share = { userId: string; amount: string };
type ExchangeShareAmounts = { userId: string; fromAmount: string; toAmount: string };

/**
 * Debts created by a shared movement. `payerId` is who loaded it: who paid the expense,
 * received the income or made the exchange. Their own share creates no debt.
 * The same flows, paid, are the settlements of a movement loaded as settled.
 */
export const shareFlows = {
  expense(payerId: string, currency: Currency, shares: Share[]): DebtFlow[] {
    return shares
      .filter((s) => s.userId !== payerId)
      .map((s) => ({ fromUserId: s.userId, toUserId: payerId, currency, amount: s.amount }));
  },

  income(payerId: string, currency: Currency, shares: Share[]): DebtFlow[] {
    return shares
      .filter((s) => s.userId !== payerId)
      .map((s) => ({ fromUserId: payerId, toUserId: s.userId, currency, amount: s.amount }));
  },

  /** Members owe their part of what was given and are owed their part of what was received. */
  exchange(
    payerId: string,
    fromCurrency: Currency,
    toCurrency: Currency,
    shares: ExchangeShareAmounts[]
  ): DebtFlow[] {
    return shares
      .filter((s) => s.userId !== payerId)
      .flatMap((s) => [
        { fromUserId: s.userId, toUserId: payerId, currency: fromCurrency, amount: s.fromAmount },
        { fromUserId: payerId, toUserId: s.userId, currency: toCurrency, amount: s.toAmount },
      ]);
  },
};

/** A payment from `fromUserId` to `toUserId` cancels that much of the debt between them. */
export function settlementFlow(s: DebtFlow): DebtFlow {
  return { ...s, fromUserId: s.toUserId, toUserId: s.fromUserId };
}

export type MemberDebt = { userId: string; ARS: string; USD: string };

/**
 * Net debt between `me` and every other member, per currency. Never mixes currencies.
 * Positive: they owe me. Negative: I owe them. Members with everything in 0 are left out.
 */
export function netDebts(me: string, flows: DebtFlow[]): MemberDebt[] {
  const byMember = new Map<string, Record<Currency, Decimal>>();
  const entry = (userId: string) => {
    let row = byMember.get(userId);
    if (!row) {
      row = { ARS: new Decimal(0), USD: new Decimal(0) };
      byMember.set(userId, row);
    }
    return row;
  };

  for (const f of flows) {
    if (f.fromUserId === f.toUserId) continue;
    if (f.toUserId === me) {
      const row = entry(f.fromUserId);
      row[f.currency] = row[f.currency].plus(f.amount);
    } else if (f.fromUserId === me) {
      const row = entry(f.toUserId);
      row[f.currency] = row[f.currency].minus(f.amount);
    }
  }

  return [...byMember.entries()]
    .filter(([, row]) => !row.ARS.isZero() || !row.USD.isZero())
    .map(([userId, row]) => ({ userId, ARS: row.ARS.toFixed(2), USD: row.USD.toFixed(2) }));
}
