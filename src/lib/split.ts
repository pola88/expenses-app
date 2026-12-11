import Decimal from 'decimal.js';

/** Percent of a shared movement that belongs to one member. */
export type SplitEntry = { userId: string; percent: string };

export type ShareAmount = SplitEntry & { amount: string };

const HUNDRED = new Decimal(100);

/** Equal parts with 2 decimals. The last member takes the remainder (33.33 / 33.33 / 33.34). */
export function equalSplit(userIds: string[]): SplitEntry[] {
  if (userIds.length === 0) return [];
  const part = HUNDRED.div(userIds.length).toDecimalPlaces(2, Decimal.ROUND_DOWN);
  return userIds.map((userId, i) => ({
    userId,
    percent: (i === userIds.length - 1 ? HUNDRED.minus(part.times(i)) : part).toFixed(2),
  }));
}

/** Why the split is not valid, or null. Members are the current household members. */
export function splitError(split: SplitEntry[], memberIds: string[]): string | null {
  if (split.length === 0) return 'El reparto está vacío';
  const members = new Set(memberIds);
  const seen = new Set<string>();
  let total = new Decimal(0);
  for (const { userId, percent } of split) {
    if (!members.has(userId)) return 'El reparto incluye a alguien que no es del hogar';
    if (seen.has(userId)) return 'El reparto repite un miembro';
    seen.add(userId);
    const value = new Decimal(percent);
    if (value.lt(0) || value.gt(100)) return 'Cada porcentaje va de 0 a 100';
    total = total.plus(value);
  }
  return total.eq(100) ? null : 'El reparto tiene que sumar 100%';
}

/**
 * Each member's part of `amount`. Parts are rounded down to cents and the last member takes
 * the remainder, so they always add up to the exact amount and none is negative.
 */
export function splitAmount(amount: string, split: SplitEntry[]): ShareAmount[] {
  const total = new Decimal(amount);
  let assigned = new Decimal(0);
  return split.map(({ userId, percent }, i) => {
    const part =
      i === split.length - 1
        ? total.minus(assigned)
        : total.times(percent).div(HUNDRED).toDecimalPlaces(2, Decimal.ROUND_DOWN);
    assigned = assigned.plus(part);
    return { userId, percent: new Decimal(percent).toFixed(2), amount: part.toFixed(2) };
  });
}

type ShareRow = { userId: string; percent: { toString(): string }; amount: { toString(): string } };

/** Saved shares (Prisma decimals) as plain strings. */
export const toShareAmounts = (rows: ShareRow[]): ShareAmount[] =>
  rows.map((s) => ({
    userId: s.userId,
    percent: s.percent.toString(),
    amount: s.amount.toString(),
  }));

type SharedMovement = {
  householdId: string | null;
  settled: boolean;
  shares: { userId: string; percent: string }[];
};

/** Sharing fields of a saved movement, to edit it in a form. */
export const sharingOf = ({ householdId, settled, shares }: SharedMovement) => ({
  shared: householdId !== null,
  split: shares.length > 0 ? shares.map(({ userId, percent }) => ({ userId, percent })) : undefined,
  settled,
});
