import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export const categoryRepository = {
  findByHousehold(householdId: string) {
    return prisma.category.findMany({ where: { householdId }, orderBy: { name: 'asc' } });
  },

  /**
   * Categories with their count of expenses (excluding templates) for the period.
   * Only counts the expenses in `access`, so other members' personal ones don't show.
   */
  findWithUsage(
    householdId: string,
    access: Prisma.ExpenseWhereInput,
    { from, to }: { from: Date; to: Date }
  ) {
    return prisma.category.findMany({
      where: { householdId },
      include: {
        _count: {
          select: {
            expenses: { where: { ...access, isRecurring: false, date: { gte: from, lte: to } } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  },

  findById(id: string, householdId: string) {
    return prisma.category.findFirst({ where: { id, householdId } });
  },

  create(data: { name: string; icon: string; color: string; householdId: string }) {
    return prisma.category.create({ data });
  },

  update(
    id: string,
    householdId: string,
    data: Partial<{ name: string; icon: string; color: string }>
  ) {
    return prisma.category.update({ where: { id, householdId }, data });
  },

  delete(id: string, householdId: string) {
    return prisma.category.delete({ where: { id, householdId } });
  },
};
