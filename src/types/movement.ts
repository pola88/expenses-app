export type MovementType = 'expense' | 'income' | 'exchange';
export type RecurringType = 'expense' | 'income';

export type Currency = 'ARS' | 'USD';

export type Category = { id: string; name: string; icon: string; color: string };

/** Part of a shared movement that belongs to one member. Decimals as strings. */
export type Share = { userId: string; percent: string; amount: string };
export type ExchangeShare = {
  userId: string;
  percent: string;
  fromAmount: string;
  toAmount: string;
};

/**
 * Personal (`householdId` null) or shared with the household and split in `shares`.
 * `user` loaded it: for a shared movement, who paid or received it.
 */
type Sharing<S> = { householdId: string | null; settled: boolean; shares: S[] };

export type MovementExpense = {
  type: 'expense';
  id: string;
  date: string;
  amount: string;
  currency: 'ARS' | 'USD';
  description: string;
  isRecurring: boolean;
  recurringSourceId: string | null;
  category: { id: string; name: string; icon: string; color: string };
  user: { id: string; name: string | null };
} & Sharing<Share>;

export type MovementIncome = {
  type: 'income';
  id: string;
  date: string;
  amount: string;
  currency: 'ARS' | 'USD';
  description: string;
  isRecurring: boolean;
  recurringSourceId: string | null;
  user: { id: string; name: string | null };
} & Sharing<Share>;

export type ExpenseTemplate = {
  type: 'expense';
  id: string;
  amount: string;
  currency: 'ARS' | 'USD';
  description: string;
  recurringDay: number;
  recurringActive: boolean;
  categoryId: string;
  category: { id: string; name: string; icon: string; color: string };
  date: string;
  user: { id: string; name: string | null };
} & Sharing<Share>;

export type IncomeTemplate = {
  type: 'income';
  id: string;
  amount: string;
  currency: 'ARS' | 'USD';
  description: string;
  recurringDay: number;
  recurringActive: boolean;
  date: string;
  user: { id: string; name: string | null };
} & Sharing<Share>;

export type RecurringTemplate = ExpenseTemplate | IncomeTemplate;

export type MovementExchange = {
  type: 'exchange';
  id: string;
  date: string;
  fromCurrency: 'ARS' | 'USD';
  toCurrency: 'ARS' | 'USD';
  fromAmount: string;
  toAmount: string;
  exchangeRate: string;
  commissionType: string;
  commissionValue: string;
  user: { id: string; name: string | null };
} & Sharing<ExchangeShare>;

export type Movement = MovementExpense | MovementIncome | MovementExchange;
