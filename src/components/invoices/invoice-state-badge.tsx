import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import type { InvoiceState } from '@/types/invoice';

const COLORS: Partial<Record<InvoiceState, string>> = {
  paid: 'bg-income-tint text-income',
  overdue: 'bg-destructive/10 text-destructive',
};

export function InvoiceStateBadge({ state }: { state: InvoiceState }) {
  const t = useTranslations('invoices.states');
  return (
    <span
      className={cn(
        'shrink-0 rounded-[5px] bg-muted px-1.5 py-0.5 text-xs font-medium text-secondary-foreground',
        COLORS[state]
      )}
    >
      {t(state)}
    </span>
  );
}
