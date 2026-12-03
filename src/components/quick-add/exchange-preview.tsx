import Decimal from 'decimal.js';
import { useTranslations } from 'next-intl';
import { formatAmount } from '@/lib/money';
import type { Currency } from '@/types/movement';

type ExchangePreviewProps = {
  gross: Decimal;
  commission: Decimal;
  receives: Decimal;
  currency: Currency;
};

export function ExchangePreview({ gross, commission, receives, currency }: ExchangePreviewProps) {
  const t = useTranslations('quickAdd.exchange');

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-1.5 rounded-xl bg-sidebar px-4 py-3.5 text-[13px] text-secondary-foreground"
    >
      <div className="flex justify-between">
        <span>{t('subtotal')}</span>
        <span className="font-mono">
          {formatAmount(gross)} {currency}
        </span>
      </div>
      <div className="flex justify-between">
        <span>{t('commission')}</span>
        <span className="font-mono">
          {commission.gt(0) && '− '}
          {formatAmount(commission)} {currency}
        </span>
      </div>
      <div className="mt-0.5 flex items-baseline justify-between border-t border-input pt-2 text-foreground">
        <span className="text-sm font-semibold">{t('receivesTotal')}</span>
        <span className="font-mono text-[22px] font-semibold">
          {formatAmount(receives)} <span className="text-xs text-muted-foreground">{currency}</span>
        </span>
      </div>
    </div>
  );
}
