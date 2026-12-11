import { incomeService } from '@/services/income.service';
import { expenseService } from '@/services/expense.service';
import type { Ctx } from '@/lib/scope';

/**
 * Creates this month's instances of recurring incomes and expenses the user can see:
 * the household's shared templates and their own personal ones.
 * Idempotent and safe under concurrent calls (DB unique + skipDuplicates).
 * Must run before any balance/summary calculation.
 */
export async function ensureRecurringSynced(ctx: Ctx): Promise<void> {
  await Promise.all([
    incomeService.syncRecurringIncomes(ctx),
    expenseService.syncRecurringExpenses(ctx),
  ]);
}
