import Decimal from 'decimal.js';
import { splitAmount, type SplitEntry } from '@/lib/split';

const PERCENT = /^\d{1,3}(\.\d{1,2})?$/;
const AMOUNT = /^\d+(\.\d{1,4})?$/;

/**
 * Live preview of a split while it is being typed: the total percent and each member's part.
 * Parts are only shown when every percent is valid and they add up to 100.
 */
export function useSplitPreview(amount: string | undefined, split: SplitEntry[]) {
  const validPercents = split.every((s) => PERCENT.test(s.percent));
  const total = validPercents
    ? split.reduce((acc, s) => acc.plus(s.percent), new Decimal(0))
    : null;
  const complete = total?.eq(100) ?? false;

  const parts = new Map<string, string>();
  if (complete && amount && AMOUNT.test(amount)) {
    for (const s of splitAmount(amount, split)) parts.set(s.userId, s.amount);
  }

  return { total: total?.toFixed(2) ?? null, complete, parts };
}
