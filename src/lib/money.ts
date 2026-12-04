import Decimal from 'decimal.js';

const esAR = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatAmount(amount: string | number | Decimal): string {
  return esAR.format(new Decimal(amount.toString()).toNumber());
}

export function formatMoney(amount: string | number | Decimal, currency: 'ARS' | 'USD'): string {
  const prefix = currency === 'ARS' ? 'ARS$' : 'USD$';
  return `${prefix} ${formatAmount(amount)}`;
}

export function formatRate(rate: string | number | Decimal): string {
  return esAR.format(new Decimal(rate.toString()).toNumber());
}

/** Monto corto para mobile: los ARS desde 1.000 van sin decimales. */
export function formatShortAmount(amount: string | number | Decimal, currency: 'ARS' | 'USD') {
  const value = new Decimal(amount.toString());
  if (currency === 'ARS' && value.abs().gte(1000)) {
    return value.toNumber().toLocaleString('es-AR', { maximumFractionDigits: 0 });
  }
  return formatAmount(value);
}

const enUS = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Monto en formato inglés, para el PDF de facturas: "6,620.00". */
export function formatAmountEn(amount: string | Decimal): string {
  return enUS.format(new Decimal(amount.toString()).toNumber());
}
