import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { formatFullDate } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import type { Invoice } from '@/types/invoice';
import { InvoiceStateBadge } from './invoice-state-badge';

export function InvoiceList({ invoices }: { invoices: Invoice[] }) {
  const t = useTranslations('invoices');

  return (
    <ul className="divide-y divide-border-soft overflow-hidden rounded-2xl border bg-card md:rounded-[14px]">
      {invoices.map((invoice) => (
        <li key={invoice.id}>
          <Link
            href={`/invoices/${invoice.id}`}
            className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 md:px-5.5"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm font-medium">{invoice.client.name}</span>
              <span className="truncate text-xs text-muted-foreground">
                {invoice.isRecurring
                  ? t('everyMonth', { day: invoice.recurringDay ?? 1 })
                  : `${invoice.number ?? t('noNumber')} · ${formatFullDate(invoice.date)}`}
              </span>
            </span>
            <span className="flex flex-col items-end gap-1">
              <span className="font-mono text-[13px] font-medium whitespace-nowrap">
                {formatMoney(invoice.total, invoice.currency)}
              </span>
              {invoice.isRecurring ? (
                <span className="text-xs text-muted-foreground">
                  {invoice.recurringActive ? t('active') : t('paused')}
                </span>
              ) : (
                <InvoiceStateBadge state={invoice.state} />
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
