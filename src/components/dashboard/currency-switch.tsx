'use client';

import { useCurrency } from '@/components/currency-provider';
import { CURRENCY_OPTIONS } from '@/lib/constants';
import { MyToggle } from '../toggle';

export function CurrencySwitch({ className }: { className?: string }) {
  const { currency, setCurrency } = useCurrency();

  return (
    <MyToggle
      className={className}
      items={CURRENCY_OPTIONS}
      onChange={setCurrency}
      currentValue={currency}
      mono
    />
  );
}
