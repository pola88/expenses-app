import Decimal from 'decimal.js';
import type { InvoiceState } from '@/types/invoice';

type Amount = { toString(): string };
type Line = { quantity: Amount; rate: Amount };
export type StoredStatus = 'DRAFT' | 'ISSUED' | 'CANCELLED';

/** Line amount, rounded to 2 decimals. Empty or incomplete counts as 0. */
export function lineAmount({ quantity, rate }: Line): Decimal {
  return new Decimal(quantity.toString() || 0)
    .times(rate.toString() || 0)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function invoiceTotal(lines: Line[]): Decimal {
  return lines.reduce((acc, line) => acc.plus(lineAmount(line)), new Decimal(0));
}

export function invoiceTotals(lines: Line[], payments: { amount: Amount }[]) {
  const total = invoiceTotal(lines);
  const paid = payments.reduce((acc, p) => acc.plus(p.amount.toString()), new Decimal(0));
  return { total, paid, balance: total.minus(paid) };
}

type StateInput = {
  status: StoredStatus;
  total: Decimal;
  paid: Decimal;
  dueDate: Date;
  today: Date;
};

/** Overdue once the due date ends. Overdue takes precedence over partially paid. */
export function invoiceState({ status, total, paid, dueDate, today }: StateInput): InvoiceState {
  if (status === 'DRAFT') return 'draft';
  if (status === 'CANCELLED') return 'cancelled';
  if (paid.gte(total)) return 'paid';
  if (dueDate.toISOString().slice(0, 10) < today.toISOString().slice(0, 10)) return 'overdue';
  return paid.gt(0) ? 'partial' : 'issued';
}

/** "INV-" + invoice year and month: "INV-2611". */
export function numberPrefix(date: Date): string {
  const iso = date.toISOString();
  return `INV-${iso.slice(2, 4)}${iso.slice(5, 7)}`;
}

/** Next number for the month, based on the ones already used with that prefix. */
export function nextNumber(prefix: string, used: (string | null)[]): string {
  const last = used.reduce((max, number) => {
    const suffix = number?.startsWith(prefix) ? number.slice(prefix.length) : '';
    // A manually typed number may not follow the format: it doesn't count
    return /^\d{1,6}$/.test(suffix) ? Math.max(max, parseInt(suffix, 10)) : max;
  }, 0);
  return `${prefix}${String(last + 1).padStart(3, '0')}`;
}
