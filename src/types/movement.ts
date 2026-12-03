export type MovementType = 'expense' | 'income' | 'exchange';
export type RecurringType = 'expense' | 'income';

export type Currency = 'ARS' | 'USD';

export type Category = { id: string; name: string; icon: string; color: string };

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
};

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
};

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
};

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
};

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
};

export type Movement = MovementExpense | MovementIncome | MovementExchange;
