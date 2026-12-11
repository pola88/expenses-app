/** Net debt with one member, per currency. Positive: they owe me. Negative: I owe them. */
export type Debt = { userId: string; name: string | null; ARS: string; USD: string };

type Person = { id: string; name: string | null };

export type Settlement = {
  id: string;
  amount: string;
  currency: 'ARS' | 'USD';
  date: string;
  fromUser: Person;
  toUser: Person;
  /** Set when it came with a movement loaded as settled: it can't be deleted on its own. */
  expenseId: string | null;
  incomeId: string | null;
  exchangeId: string | null;
};
