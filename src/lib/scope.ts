/** Who is asking: the session user and their household (null for an API key owner without one). */
export type Ctx = { userId: string; householdId: string | null };

/** Session context in the app and Telegram: the user always has a household. */
export type HouseholdCtx = { userId: string; householdId: string };

export const SCOPES = ['personal', 'household'] as const;
export type Scope = (typeof SCOPES)[number];

/**
 * Movements of a view.
 * Personal: everything the user loaded, personal or shared (it is the money that moved for them).
 * Household: every shared movement of the household.
 */
export function scopeWhere(scope: Scope, ctx: Ctx) {
  if (scope === 'personal') return { userId: ctx.userId };
  // A null householdId in a Prisma filter would match personal movements: never allow it.
  if (!ctx.householdId) throw new Error('Household scope without household');
  return { householdId: ctx.householdId };
}

/** Movements the user can read or change: shared ones of their household and their own personal ones. */
export function accessWhere(ctx: Ctx) {
  const personal = { userId: ctx.userId, householdId: null };
  return ctx.householdId ? { OR: [{ householdId: ctx.householdId }, personal] } : personal;
}

export function parseScope(value: string | null): Scope {
  return value === 'household' ? 'household' : 'personal';
}
