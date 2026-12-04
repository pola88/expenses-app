import { incomeService } from '@/services/income.service';
import { expenseService } from '@/services/expense.service';

/**
 * Creates this month's instances of recurring incomes and expenses.
 * Idempotent and safe under concurrent calls (DB unique + skipDuplicates).
 * Must run before any balance/summary calculation.
 */
export async function ensureRecurringSynced(householdId: string): Promise<void> {
  await Promise.all([
    incomeService.syncRecurringIncomes(householdId),
    expenseService.syncRecurringExpenses(householdId),
  ]);
}
