import Decimal from 'decimal.js';
import { useTranslations } from 'next-intl';
import { StatCards } from '@/components/stat-cards';
import { formatAmount } from '@/lib/money';
import { useTotals } from '@/lib/hooks/useTotals';
import type { Movement } from '@/types/movement';
import type { FilterType } from '@/types/transaction-page';

type TotalsProps = {
  movements: Movement[];
  type: FilterType;
};

export const Totals = ({ movements, type }: TotalsProps) => {
  const t = useTranslations('movements.totals');
  const totals = useTotals({ type, movements });
  if (!totals || type === 'all') return null;

  const format = (value: string) => {
    if (type !== 'exchange') return formatAmount(value);
    const amount = new Decimal(value);
    const sign = amount.isZero() ? '' : amount.isPositive() ? '+ ' : '− ';
    return `${sign}${formatAmount(amount.abs())}`;
  };

  return (
    <StatCards
      items={(['ARS', 'USD'] as const).map((currency) => ({
        label: `${t(type)} · ${currency}`,
        value: format(totals[currency]),
      }))}
    />
  );
};
