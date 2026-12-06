import { prisma } from '@/lib/prisma';

export const activityRepository = {
  /** Latest `createdAt` of each source loaded by the household (templates excluded). */
  lastCreatedAt(householdId: string) {
    const max = { _max: { createdAt: true } } as const;
    return Promise.all([
      prisma.income.aggregate({ where: { householdId, isRecurring: false }, ...max }),
      prisma.expense.aggregate({ where: { householdId, isRecurring: false }, ...max }),
      prisma.currencyExchange.aggregate({ where: { householdId }, ...max }),
      prisma.invoice.aggregate({ where: { householdId, isRecurring: false }, ...max }),
      prisma.invoicePayment.aggregate({ where: { invoice: { householdId } }, ...max }),
    ]).then((rows) => rows.map((row) => row._max.createdAt));
  },
};
