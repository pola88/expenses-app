import { prisma } from '@/lib/prisma';

export const activityRepository = {
  /** Latest `createdAt` of each source of the user's personal view (templates excluded). */
  lastCreatedAt(userId: string) {
    const max = { _max: { createdAt: true } } as const;
    return Promise.all([
      prisma.income.aggregate({ where: { userId, isRecurring: false }, ...max }),
      prisma.expense.aggregate({ where: { userId, isRecurring: false }, ...max }),
      prisma.currencyExchange.aggregate({ where: { userId }, ...max }),
      prisma.settlement.aggregate({
        where: { OR: [{ fromUserId: userId }, { toUserId: userId }] },
        ...max,
      }),
      prisma.invoice.aggregate({ where: { userId, isRecurring: false }, ...max }),
      prisma.invoicePayment.aggregate({ where: { invoice: { userId } }, ...max }),
    ]).then((rows) => rows.map((row) => row._max.createdAt));
  },
};
