import { prisma } from '@/lib/prisma';

export const userRepository = {
  findPasswordHash(id: string) {
    return prisma.user.findUnique({ where: { id }, select: { passwordHash: true } });
  },

  updatePasswordHash(id: string, passwordHash: string) {
    return prisma.user.update({ where: { id }, data: { passwordHash }, select: { id: true } });
  },

  /** Current household members, oldest first. */
  findMembers(householdId: string) {
    return prisma.user.findMany({
      where: { householdId },
      select: { id: true, name: true },
      orderBy: { createdAt: 'asc' },
    });
  },

  findNames(ids: string[]) {
    return prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } });
  },
};
