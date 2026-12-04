import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { MyToggle } from '@/components/toggle';
import { Field } from '@/components/ui/field';
import { CURRENCY_OPTIONS } from '@/lib/constants';
import type { Currency } from '@/types/movement';

type AmountFieldProps = {
  label: string;
  registration: UseFormRegisterReturn;
  error?: string;
  currency: Currency;
  /** Without this the currency is shown as fixed. */
  onCurrencyChange?: (currency: Currency) => void;
};

export function AmountField({
  label,
  registration,
  error,
  currency,
  onCurrencyChange,
}: AmountFieldProps) {
  const t = useTranslations('common');

  return (
    <Field label={label} htmlFor={registration.name} error={error}>
      <div className="flex items-center gap-2.5 rounded-[10px] border border-input py-1.5 pr-1.5 pl-3.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <input
          {...registration}
          id={registration.name}
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          placeholder={t('amountPlaceholder')}
          aria-invalid={!!error}
          className="min-w-0 flex-1 [appearance:textfield] bg-transparent py-1 font-mono text-[32px] font-medium tracking-[-0.03em] outline-none md:text-[28px] [&::-webkit-inner-spin-button]:appearance-none"
        />
        {onCurrencyChange ? (
          <MyToggle
            label={t('currency')}
            items={CURRENCY_OPTIONS}
            currentValue={currency}
            onChange={onCurrencyChange}
            mono
          />
        ) : (
          <span className="px-2 font-mono text-[13px] font-semibold">{currency}</span>
        )}
      </div>
    </Field>
  );
}
