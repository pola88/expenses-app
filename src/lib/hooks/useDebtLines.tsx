import Decimal from 'decimal.js';
import type { Debt } from '@/types/debt';

export type DebtLine = {
  userId: string;
  name: string | null;
  currency: 'ARS' | 'USD';
  /** Always positive. */
  amount: string;
  /** True: they owe the user. False: the user owes them. */
  owesMe: boolean;
};

/** One line per member and currency with a debt. Currencies are never mixed. */
export function useDebtLines(debts: Debt[]): DebtLine[] {
  return debts.flatMap((debt) =>
    (['ARS', 'USD'] as const)
      .map((currency) => ({ currency, value: new Decimal(debt[currency]) }))
      .filter(({ value }) => !value.isZero())
      .map(({ currency, value }) => ({
        userId: debt.userId,
        name: debt.name,
        currency,
        amount: value.abs().toFixed(2),
        owesMe: value.gt(0),
      }))
  );
}
