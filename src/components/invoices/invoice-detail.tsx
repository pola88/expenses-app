import { useTranslations } from 'next-intl';
import { SettingsCard } from '@/components/settings/settings-section';
import { StatCards } from '@/components/stat-cards';
import { formatFullDate } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import type { Invoice } from '@/types/invoice';

export function InvoiceDetail({ invoice }: { invoice: Invoice }) {
  const t = useTranslations('invoices.detail');
  const money = (value: string) => formatMoney(value, invoice.currency);

  return (
    <>
      <StatCards
        className="grid-flow-row divide-x-0 divide-y md:grid-flow-col md:divide-x md:divide-y-0"
        items={[
          { label: t('total'), value: money(invoice.total) },
          { label: t('paid'), value: money(invoice.paid) },
          { label: t('balance'), value: money(invoice.balance) },
        ]}
      />
      <SettingsCard>
        <p className="border-b border-border-soft py-3 text-sm">
          <span className="font-medium">{invoice.client.name}</span>
          <span className="block text-xs text-muted-foreground">
            {t('dates', {
              date: formatFullDate(invoice.date),
              due: formatFullDate(invoice.dueDate),
            })}
          </span>
        </p>
        <ul className="divide-y divide-border-soft">
          {invoice.lines.map((line) => (
            <li key={line.id} className="flex justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0">
                {line.description}
                <span className="block text-xs text-muted-foreground">
                  {line.quantity} × {money(line.rate)}
                </span>
              </span>
              <span className="font-mono whitespace-nowrap">{money(line.amount)}</span>
            </li>
          ))}
        </ul>
      </SettingsCard>
    </>
  );
}
