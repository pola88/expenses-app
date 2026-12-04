import type { Currency } from '@/types/movement';

export type CustomField = { label: string; value: string };

export type Party = {
  name: string;
  address: string;
  city: string;
  state: string | null;
  postalCode: string | null;
  country: string;
  taxId: string | null;
  email: string | null;
  customFields: CustomField[];
};

export type Client = Party & { id: string; archivedAt: string | null };

export type InvoiceItem = {
  id: string;
  description: string;
  rate: string;
  currency: Currency;
  archivedAt: string | null;
};

/** Estado que se muestra. Los últimos tres se calculan. */
export type InvoiceState = 'draft' | 'issued' | 'cancelled' | 'paid' | 'partial' | 'overdue';

export type InvoiceLine = {
  id: string;
  description: string;
  quantity: string;
  rate: string;
  amount: string;
};

export type InvoicePayment = {
  id: string;
  amount: string;
  date: string;
  incomeId: string | null;
  incomeCreated: boolean;
};

export type Invoice = {
  id: string;
  number: string | null;
  state: InvoiceState;
  currency: Currency;
  date: string;
  dueDate: string;
  isRecurring: boolean;
  recurringDay: number | null;
  recurringActive: boolean;
  user: { id: string; name: string | null };
  clientId: string;
  client: Party;
  issuer: Party | null;
  lines: InvoiceLine[];
  payments: InvoicePayment[];
  total: string;
  paid: string;
  balance: string;
};

export type LinkableIncome = {
  id: string;
  amount: string;
  currency: Currency;
  description: string;
  date: string;
};
