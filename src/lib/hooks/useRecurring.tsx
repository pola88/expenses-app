import { useMemo, useState } from 'react';
import Decimal from 'decimal.js';
import { formatAmount } from '@/lib/money';
import type { Currency, RecurringTemplate } from '@/types/movement';

export type RecurringFilter = 'active' | 'paused' | 'all';

const PREVIEW_SIZE = 3;

/** Cantidades, total por mes y nombres de los recurrentes activos. */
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

/** Filtro por estado y búsqueda del panel de recurrentes. */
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

/** Los gastos sin descripción se muestran con el nombre de su categoría. */
export const getTemplateName = (t: RecurringTemplate) =>
  t.description || (t.type === 'expense' ? t.category.name : '');
