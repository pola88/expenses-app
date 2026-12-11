import Decimal from 'decimal.js';
import { prisma } from '@/lib/prisma';
import { incomeRepository } from '@/repositories/income.repository';
import { expenseRepository } from '@/repositories/expense.repository';
import { exchangeRepository } from '@/repositories/exchange.repository';
import { settlementRepository } from '@/repositories/settlement.repository';
import type { Movement } from '@/types/movement';
import { ensureRecurringSynced } from '@/services/recurring.service';
import { scopeWhere, type Ctx, type Scope } from '@/lib/scope';
import { toShareAmounts } from '@/lib/split';

export type WalletBalance = { ARS: string; USD: string };

export type WalletSummary = {
  /** Real money of the user. Null in the household view: it has no balance of its own. */
  balance: WalletBalance | null;
  month: {
    incomes: WalletBalance;
    expenses: WalletBalance;
    exchanges: WalletBalance;
    /** Debts paid (−) and received (+) in the month. Always 0 in the household view. */
    settlements: WalletBalance;
    net: WalletBalance;
  };
};

export type { Movement };

type CurrencySum = { currency: string; _sum: { amount: { toString(): string } | null } };

/** Adds (sign 1) or subtracts (sign −1) grouped sums to the per-currency totals. */
function applySums(totals: Record<'ARS' | 'USD', Decimal>, rows: CurrencySum[], sign: 1 | -1) {
  for (const row of rows) {
    const sum = new Decimal(row._sum.amount?.toString() ?? '0').times(sign);
    if (row.currency === 'ARS') totals.ARS = totals.ARS.plus(sum);
    else totals.USD = totals.USD.plus(sum);
  }
}

const toBalance = (totals: Record<'ARS' | 'USD', Decimal>): WalletBalance => ({
  ARS: totals.ARS.toFixed(2),
  USD: totals.USD.toFixed(2),
});

/** Real balance of the user per currency. Syncs recurring items before calculating. */
export async function getWalletBalance(ctx: Ctx): Promise<WalletBalance> {
  await ensureRecurringSynced(ctx);
  return computeBalance(ctx.userId);
}

/**
 * Real money of the user: every movement they loaded, personal or shared, for its full amount
 * (they paid or received it), plus the debts they were paid and minus the ones they paid.
 */
async function computeBalance(userId: string): Promise<WalletBalance> {
  const [incomeSums, expenseSums, exchangeFromSums, exchangeToSums, [paid, received]] =
    await Promise.all([
      prisma.income.groupBy({
        by: ['currency'],
        where: { userId, isRecurring: false },
        _sum: { amount: true },
      }),
      prisma.expense.groupBy({
        by: ['currency'],
        where: { userId, isRecurring: false },
        _sum: { amount: true },
      }),
      prisma.currencyExchange.groupBy({
        by: ['fromCurrency'],
        where: { userId },
        _sum: { fromAmount: true },
      }),
      prisma.currencyExchange.groupBy({
        by: ['toCurrency'],
        where: { userId },
        _sum: { toAmount: true },
      }),
      settlementRepository.sumByCurrency(userId),
    ]);

  const totals = { ARS: new Decimal(0), USD: new Decimal(0) };
  applySums(totals, incomeSums, 1);
  applySums(totals, expenseSums, -1);
  applySums(
    totals,
    exchangeFromSums.map((r) => ({
      currency: r.fromCurrency,
      _sum: { amount: r._sum.fromAmount },
    })),
    -1
  );
  applySums(
    totals,
    exchangeToSums.map((r) => ({ currency: r.toCurrency, _sum: { amount: r._sum.toAmount } })),
    1
  );
  applySums(totals, paid, -1);
  applySums(totals, received, 1);

  return toBalance(totals);
}

const ZERO: WalletBalance = { ARS: '0.00', USD: '0.00' };

/** Net debts paid and received by the user in the range. */
async function monthSettlements(userId: string, from: Date, to: Date): Promise<WalletBalance> {
  const [paid, received] = await settlementRepository.sumByCurrency(userId, { from, to });
  const totals = { ARS: new Decimal(0), USD: new Decimal(0) };
  applySums(totals, paid, -1);
  applySums(totals, received, 1);
  return toBalance(totals);
}

export async function getWalletSummary(
  scope: Scope,
  ctx: Ctx,
  month: Date
): Promise<WalletSummary> {
  const y = month.getUTCFullYear();
  const mo = month.getUTCMonth();
  const from = new Date(Date.UTC(y, mo, 1));
  const to = new Date(Date.UTC(y, mo + 1, 0, 23, 59, 59, 999));
  const personal = scope === 'personal';
  const where = scopeWhere(scope, ctx);

  // Sync before reading: otherwise the parallel queries may not see the new instances.
  await ensureRecurringSynced(ctx);

  const [balance, monthIncomes, monthExpenses, monthExchanges, settlements] = await Promise.all([
    personal ? computeBalance(ctx.userId) : null,
    incomeRepository.findMany(where, { from, to }),
    expenseRepository.findMany(where, { from, to }),
    exchangeRepository.findMany(where, { from, to }),
    personal ? monthSettlements(ctx.userId, from, to) : ZERO,
  ]);

  const sum = (items: { currency: string; amount: { toString(): string } }[], currency: string) =>
    items
      .filter((i) => i.currency === currency)
      .reduce((acc, i) => acc.plus(i.amount.toString()), new Decimal(0))
      .toFixed(2);

  const incomes = { ARS: sum(monthIncomes, 'ARS'), USD: sum(monthIncomes, 'USD') };
  const expenses = { ARS: sum(monthExpenses, 'ARS'), USD: sum(monthExpenses, 'USD') };

  // Net effect of exchanges on each currency: what went out (−) and what came in (+)
  let exchangeARS = new Decimal(0);
  let exchangeUSD = new Decimal(0);
  for (const ex of monthExchanges) {
    if (ex.fromCurrency === 'ARS') exchangeARS = exchangeARS.minus(ex.fromAmount.toString());
    else exchangeUSD = exchangeUSD.minus(ex.fromAmount.toString());
    if (ex.toCurrency === 'ARS') exchangeARS = exchangeARS.plus(ex.toAmount.toString());
    else exchangeUSD = exchangeUSD.plus(ex.toAmount.toString());
  }
  const exchanges = { ARS: exchangeARS.toFixed(2), USD: exchangeUSD.toFixed(2) };

  const net = (c: 'ARS' | 'USD') =>
    new Decimal(incomes[c]).minus(expenses[c]).plus(exchanges[c]).plus(settlements[c]).toFixed(2);

  return {
    balance,
    month: {
      incomes,
      expenses,
      exchanges,
      settlements,
      net: { ARS: net('ARS'), USD: net('USD') },
    },
  };
}

export type CategoryBreakdown = {
  id: string;
  name: string;
  icon: string;
  color: string;
  ARS: string;
  USD: string;
};

export async function getCategoryBreakdown(
  scope: Scope,
  ctx: Ctx,
  month: Date
): Promise<CategoryBreakdown[]> {
  const y = month.getUTCFullYear();
  const mo = month.getUTCMonth();
  const from = new Date(Date.UTC(y, mo, 1));
  const to = new Date(Date.UTC(y, mo + 1, 1));

  const expenses = await prisma.expense.findMany({
    where: { ...scopeWhere(scope, ctx), isRecurring: false, date: { gte: from, lt: to } },
    select: {
      amount: true,
      currency: true,
      category: { select: { id: true, name: true, icon: true, color: true } },
    },
  });

  const grouped: Record<
    string,
    {
      name: string;
      icon: string;
      color: string;
      ARS: Decimal;
      USD: Decimal;
    }
  > = {};

  for (const exp of expenses) {
    const { id, name, icon, color } = exp.category;
    if (!grouped[id]) grouped[id] = { name, icon, color, ARS: new Decimal(0), USD: new Decimal(0) };
    grouped[id][exp.currency] = grouped[id][exp.currency].plus(exp.amount.toString());
  }

  return Object.entries(grouped).map(([id, { name, icon, color, ARS, USD }]) => ({
    id,
    name,
    icon,
    color,
    ARS: ARS.toFixed(2),
    USD: USD.toFixed(2),
  }));
}

export async function getRecentMovements(
  scope: Scope,
  ctx: Ctx,
  limit = 10,
  filter?: { from: Date; to: Date }
): Promise<Movement[]> {
  const where = scopeWhere(scope, ctx);
  const [expenses, incomes, exchanges] = await Promise.all([
    expenseRepository.findMany(where, filter),
    incomeRepository.findMany(where, filter),
    exchangeRepository.findMany(where, filter),
  ]);

  const movements: Movement[] = [
    ...expenses.map((e) => ({
      type: 'expense' as const,
      id: e.id,
      date: e.date.toISOString(),
      amount: e.amount.toString(),
      currency: e.currency,
      description: e.description,
      isRecurring: e.isRecurring,
      recurringSourceId: e.recurringSourceId,
      category: {
        id: e.category.id,
        name: e.category.name,
        icon: e.category.icon,
        color: e.category.color,
      },
      user: e.user,
      householdId: e.householdId,
      settled: e.settled,
      shares: toShareAmounts(e.shares),
    })),
    ...incomes.map((i) => ({
      type: 'income' as const,
      id: i.id,
      date: i.date.toISOString(),
      amount: i.amount.toString(),
      currency: i.currency,
      description: i.description,
      isRecurring: i.isRecurring,
      recurringSourceId: i.recurringSourceId,
      user: i.user,
      householdId: i.householdId,
      settled: i.settled,
      shares: toShareAmounts(i.shares),
    })),
    ...exchanges.map((ex) => ({
      type: 'exchange' as const,
      id: ex.id,
      date: ex.date.toISOString(),
      fromCurrency: ex.fromCurrency,
      toCurrency: ex.toCurrency,
      fromAmount: ex.fromAmount.toString(),
      toAmount: ex.toAmount.toString(),
      exchangeRate: ex.exchangeRate.toString(),
      commissionType: ex.commissionType,
      commissionValue: ex.commissionValue.toString(),
      user: ex.user,
      householdId: ex.householdId,
      settled: ex.settled,
      shares: ex.shares.map((s) => ({
        userId: s.userId,
        percent: s.percent.toString(),
        fromAmount: s.fromAmount.toString(),
        toAmount: s.toAmount.toString(),
      })),
    })),
  ];

  return movements.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}
