import Decimal from 'decimal.js';
import { useTranslations } from 'next-intl';
import { formatAmount, formatRate, formatShortAmount } from '@/lib/money';
import type { Movement } from '@/types/movement';

type RowView = {
  icon: string;
  /** Color de la categoría; sin esto el ícono usa `iconClassName`. */
  iconColor?: string;
  iconClassName?: string;
  title: string;
  /** Detalle debajo del título. */
  meta?: string;
  category: string;
  amount: { value: string; short: string; currency: string; className: string };
};

export const useRowView = (movement: Movement): RowView => {
  const t = useTranslations('dashboard.movement');

  if (movement.type === 'exchange') {
    const { fromAmount, fromCurrency, toAmount, toCurrency } = movement;
    const commission = formatCommission(movement);
    return {
      icon: '⇄',
      iconClassName: 'bg-muted text-secondary-foreground',
      title: fromCurrency === 'USD' ? t('sellUsd') : t('buyUsd'),
      meta: [`$1 = ${formatRate(movement.exchangeRate)}`, commission].filter(Boolean).join(' · '),
      category: t('exchange'),
      amount: {
        value: `${formatAmount(fromAmount)} → ${formatAmount(toAmount)}`,
        short: `${formatShortAmount(fromAmount, fromCurrency)} → ${formatShortAmount(toAmount, toCurrency)}`,
        currency: `${fromCurrency} → ${toCurrency}`,
        className: 'text-foreground',
      },
    };
  }

  const isIncome = movement.type === 'income';
  const sign = isIncome ? '+' : '−';

  return {
    ...(isIncome
      ? { icon: '↑', iconClassName: 'bg-income-tint text-income', category: t('income') }
      : {
          icon: movement.category.icon,
          iconColor: movement.category.color,
          category: movement.category.name,
        }),
    title: movement.description || (isIncome ? t('income') : movement.category.name),
    meta: movement.recurringSourceId ? t('recurring') : undefined,
    amount: {
      value: `${sign} ${formatAmount(movement.amount)}`,
      short: `${sign} ${formatShortAmount(movement.amount, movement.currency)}`,
      currency: movement.currency,
      className: isIncome ? 'text-income' : 'text-expense',
    },
  };
};

type Commission = { commissionType: string; commissionValue: string; toCurrency: string };

/** Comisión legible, o vacío si el cambio no tuvo. */
export const formatCommission = ({ commissionType, commissionValue, toCurrency }: Commission) => {
  if (new Decimal(commissionValue).lte(0)) return '';
  const value = formatAmount(commissionValue);
  return commissionType === 'pct' ? `${value} %` : `${value} ${toCurrency}`;
};
