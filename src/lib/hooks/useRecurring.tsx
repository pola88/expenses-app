import { useMemo, useState } from 'react';
import Decimal from 'decimal.js';
import { formatAmount } from '@/lib/money';
import type { Currency, RecurringTemplate } from '@/types/movement';

export type RecurringFilter = 'active' | 'paused' | 'all';

const PREVIEW_SIZE = 3;

/** Counts, monthly total and names of active recurring items. */
export const useRecurringSummary = (templates: RecurringTemplate[]) =>
  useMemo(() => {
    const active = templates
      .filter((t) => t.recurringActive)
      .sort((a, b) => a.recurringDay - b.recurringDay);
    const sum = (currency: Currency) =>
      formatAmount(
        active
          .filter((t) => t.currency === currency)
          .reduce((acc, t) => acc.plus(t.amount), new Decimal(0))
      );

    return {
      active: active.length,
      paused: templates.length - active.length,
      total: templates.length,
      ARS: sum('ARS'),
      USD: sum('USD'),
      preview: active.slice(0, PREVIEW_SIZE).map(getTemplateName).join(', '),
      more: Math.max(active.length - PREVIEW_SIZE, 0),
    };
  }, [templates]);

/** Status filter and search for the recurring panel. */
export const useRecurringFilter = (templates: RecurringTemplate[]) => {
  const [filter, setFilter] = useState<RecurringFilter>('active');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templates
      .filter((t) => filter === 'all' || (filter === 'active') === t.recurringActive)
      .filter((t) => {
        const category = t.type === 'expense' ? t.category.name : '';
        return `${t.description} ${category}`.toLowerCase().includes(q);
      })
      .sort((a, b) => a.recurringDay - b.recurringDay);
  }, [templates, filter, query]);

  return { filter, setFilter, query, setQuery, filtered };
};

/** Expenses without a description are shown with their category name. */
export const getTemplateName = (t: RecurringTemplate) =>
  t.description || (t.type === 'expense' ? t.category.name : '');
