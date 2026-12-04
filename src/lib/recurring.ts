import { daysInMonth } from '@/lib/date';

/** Period of a recurring instance: "YYYY-MM" (month is 0-based, like Date). */
export function recurringPeriod(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

type Template = { id: string; recurringDay: number | null };

export type PlannedInstance<T extends Template> = {
  template: T;
  date: Date;
  period: string;
};

/**
 * Decides which instances to create this month: one per active template that
 * doesn't have an instance yet. The day is clamped to the month's last day (e.g. 31 → 30).
 * Pure function: real idempotency under concurrent requests is guaranteed by the
 * unique (recurringSourceId, recurringPeriod) constraint in the database.
 */
export function planRecurringInstances<T extends Template>(
  templates: T[],
  existingSourceIds: Set<string | null>,
  year: number,
  month: number
): PlannedInstance<T>[] {
  const period = recurringPeriod(year, month);
  const lastDay = daysInMonth(year, month);

  return templates
    .filter((t) => t.recurringDay !== null && !existingSourceIds.has(t.id))
    .map((template) => ({
      template,
      date: new Date(Date.UTC(year, month, Math.min(template.recurringDay!, lastDay))),
      period,
    }));
}
