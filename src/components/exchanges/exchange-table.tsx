import { useTranslations } from 'next-intl';
import { Initials } from '@/components/initials';
import { MovementActions } from '@/components/movement/movement-actions';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/date';
import { formatCommission } from '@/lib/hooks/movement-table/useRow';
import { formatAmount, formatRate } from '@/lib/money';
import type { MovementExchange } from '@/types/movement';

export function ExchangeTable({ exchanges }: { exchanges: MovementExchange[] }) {
  const t = useTranslations('exchanges');

  return (
    <div className="overflow-hidden rounded-[14px] border bg-card">
      <Table>
        <TableHeader className="text-xs [&_th]:font-medium [&_th]:text-muted-foreground">
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-5.5">{t('date')}</TableHead>
            <TableHead>{t('operation')}</TableHead>
            <TableHead className="text-right">{t('gave')}</TableHead>
            <TableHead className="text-right">{t('received')}</TableHead>
            <TableHead className="text-right">{t('rate')}</TableHead>
            <TableHead className="text-right">{t('commission')}</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {exchanges.map((x) => (
            <TableRow
              key={x.id}
              className="group border-border-soft hover:bg-[#fcfbf9] [&_td]:py-3"
            >
              <TableCell className="pl-5.5 text-[13px] text-secondary-foreground">
                {formatDate(x.date)}
              </TableCell>
              <TableCell className="font-medium">
                {x.fromCurrency === 'USD' ? t('sale') : t('purchase')}
              </TableCell>
              <MoneyCell value={x.fromAmount} currency={x.fromCurrency} />
              <MoneyCell value={x.toAmount} currency={x.toCurrency} />
              <TableCell className="text-right font-mono text-[#4a4945]">
                {formatRate(x.exchangeRate)}
              </TableCell>
              <TableCell className="text-right font-mono text-muted-foreground">
                {formatCommission(x) || '—'}
              </TableCell>
              <TableCell className="w-20 pr-4">
                <div className="flex items-center justify-end gap-2">
                  <Initials name={x.user.name} />
                  <MovementActions movement={x} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const MoneyCell = ({ value, currency }: { value: string; currency: string }) => (
  <TableCell className="text-right font-mono">
    {formatAmount(value)} <span className="text-[11px] text-muted-foreground">{currency}</span>
  </TableCell>
);
