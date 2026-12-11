import Decimal from 'decimal.js';
import { useTranslations } from 'next-intl';
import { formatAmount, formatRate, formatShortAmount } from '@/lib/money';
import type { Movement } from '@/types/movement';
import { useCurrentUser } from '@/components/current-user-provider';

type RowView = {
  icon: string;
  /** Category color; without it the icon uses `iconClassName`. */
  iconColor?: string;
  iconClassName?: string;
  title: string;
  /** Detail below the title. */
  meta?: string;
  category: string;
  amount: { value: string; short: string; currency: string; className: string };
};

/**
 * "Hogar" / "Hogar · saldado" and the viewer's part, for a shared movement.
 * Empty for a personal one.
 */
const useSharingMeta = (movement: Movement): string[] => {
  const t = useTranslations('dashboard.movement');
  const me = useCurrentUser().id;
  if (movement.householdId === null) return [];

  const label = movement.settled ? t('sharedSettled') : t('shared');
  const mine = movement.shares.find((s) => s.userId === me);
  if (!mine) return [label];
  // For an exchange, the part of what was given
  const amount = 'fromAmount' in mine ? mine.fromAmount : mine.amount;
  return [label, t('yourPart', { amount: formatAmount(amount) })];
};

export const useRowView = (movement: Movement): RowView => {
  const t = useTranslations('dashboard.movement');
  const sharing = useSharingMeta(movement);

  if (movement.type === 'exchange') {
    const { fromAmount, fromCurrency, toAmount, toCurrency } = movement;
    const commission = formatCommission(movement);
    return {
      icon: '⇄',
      iconClassName: 'bg-muted text-secondary-foreground',
      title: fromCurrency === 'USD' ? t('sellUsd') : t('buyUsd'),
      meta: [`$1 = ${formatRate(movement.exchangeRate)}`, commission, ...sharing]
        .filter(Boolean)
        .join(' · '),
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
    meta:
      [movement.recurringSourceId ? t('recurring') : '', ...sharing].filter(Boolean).join(' · ') ||
      undefined,
    amount: {
      value: `${sign} ${formatAmount(movement.amount)}`,
      short: `${sign} ${formatShortAmount(movement.amount, movement.currency)}`,
      currency: movement.currency,
      className: isIncome ? 'text-income' : 'text-expense',
    },
  };
};

type Commission = { commissionType: string; commissionValue: string; toCurrency: string };

/** Readable fee, or empty if the exchange had none. */
export const formatCommission = ({ commissionType, commissionValue, toCurrency }: Commission) => {
  if (new Decimal(commissionValue).lte(0)) return '';
  const value = formatAmount(commissionValue);
  return commissionType === 'pct' ? `${value} %` : `${value} ${toCurrency}`;
};
