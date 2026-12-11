import { expenseRepository } from '@/repositories/expense.repository';
import { incomeRepository } from '@/repositories/income.repository';
import { exchangeRepository } from '@/repositories/exchange.repository';
import { settlementRepository } from '@/repositories/settlement.repository';
import { userRepository } from '@/repositories/user.repository';
import { netDebts, settlementFlow, shareFlows, type MemberDebt } from '@/lib/debt';
import type { HouseholdCtx } from '@/lib/scope';

export type Debt = MemberDebt & { name: string | null };

/**
 * Net debt between the user and each household member, per currency.
 * Calculated from the splits and settlements, never stored.
 * Positive: they owe the user. Negative: the user owes them.
 */
export async function getDebts(ctx: HouseholdCtx): Promise<Debt[]> {
  const { householdId, userId } = ctx;
  const [expenseShares, incomeShares, exchangeShares, settlements] = await Promise.all([
    expenseRepository.findSharesForDebts(householdId, userId),
    incomeRepository.findSharesForDebts(householdId, userId),
    exchangeRepository.findSharesForDebts(householdId, userId),
    settlementRepository.findForUser(householdId, userId),
  ]);

  const share = (s: { userId: string; amount: { toString(): string } }) => ({
    userId: s.userId,
    amount: s.amount.toString(),
  });

  const flows = [
    ...expenseShares.flatMap((s) =>
      shareFlows.expense(s.expense.userId, s.expense.currency, [share(s)])
    ),
    ...incomeShares.flatMap((s) =>
      shareFlows.income(s.income.userId, s.income.currency, [share(s)])
    ),
    ...exchangeShares.flatMap((s) =>
      shareFlows.exchange(s.exchange.userId, s.exchange.fromCurrency, s.exchange.toCurrency, [
        { userId: s.userId, fromAmount: s.fromAmount.toString(), toAmount: s.toAmount.toString() },
      ])
    ),
    ...settlements.map((s) =>
      settlementFlow({
        fromUserId: s.fromUserId,
        toUserId: s.toUserId,
        currency: s.currency,
        amount: s.amount.toString(),
      })
    ),
  ];

  const debts = netDebts(userId, flows);
  if (debts.length === 0) return [];

  // Includes people who are no longer members but still have debts
  const names = new Map(
    (await userRepository.findNames(debts.map((d) => d.userId))).map((u) => [u.id, u.name])
  );
  return debts.map((d) => ({ ...d, name: names.get(d.userId) ?? null }));
}
