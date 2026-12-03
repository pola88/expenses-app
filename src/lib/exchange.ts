import Decimal from 'decimal.js';
import type { Currency } from '@/types/movement';

type ExchangeInput = {
  fromCurrency: Currency;
  fromAmount?: string;
  exchangeRate?: string;
  commissionType: 'pct' | 'fixed';
  commissionValue?: string;
};

const parse = (value?: string) => {
  try {
    return new Decimal(value || 0);
  } catch {
    return new Decimal(0);
  }
};

/** Subtotal, comisión y monto que se recibe. La comisión fija va en la moneda que se recibe. */
export function computeExchange(input: ExchangeInput) {
  const from = parse(input.fromAmount);
  const rate = parse(input.exchangeRate);
  const commissionValue = parse(input.commissionValue);

  if (from.lte(0) || rate.lte(0)) {
    return { gross: new Decimal(0), commission: new Decimal(0), receives: new Decimal(0) };
  }

  const gross = input.fromCurrency === 'USD' ? from.times(rate) : from.div(rate);
  const commission =
    input.commissionType === 'pct' ? gross.times(commissionValue).div(100) : commissionValue;

  return { gross, commission, receives: Decimal.max(gross.minus(commission), 0) };
}
