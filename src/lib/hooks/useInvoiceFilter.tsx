import { useState } from 'react';
import type { Invoice, InvoiceState } from '@/types/invoice';

export const INVOICE_FILTERS = ['all', 'draft', 'pending', 'paid', 'cancelled'] as const;
export type InvoiceFilter = (typeof INVOICE_FILTERS)[number];

const PENDING: InvoiceState[] = ['issued', 'partial', 'overdue'];

export const useInvoiceFilter = (invoices: Invoice[]) => {
  const [filter, setFilter] = useState<InvoiceFilter>('all');
  const filtered = invoices.filter(({ state }) => {
    if (filter === 'all') return true;
    return filter === 'pending' ? PENDING.includes(state) : state === filter;
  });
  return { filter, setFilter, filtered };
};
