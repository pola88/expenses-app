import { prisma } from '@/lib/prisma';

const publicFields = { id: true, name: true, prefix: true, lastUsedAt: true, createdAt: true };

export const apiKeyRepository = {
  create(data: { userId: string; name: string; keyHash: string; prefix: string }) {
    return prisma.apiKey.create({ data, select: publicFields });
  },

  /** Includes the owner's current household: the key itself has no data scope. */
  findByHash(keyHash: string) {
    return prisma.apiKey.findUnique({
      where: { keyHash },
      select: { id: true, userId: true, lastUsedAt: true, user: { select: { householdId: true } } },
    });
  },

  listByUser(userId: string) {
    return prisma.apiKey.findMany({
      where: { userId },
      select: publicFields,
      orderBy: { createdAt: 'desc' },
    });
  },

  countByUser(userId: string) {
    return prisma.apiKey.count({ where: { userId } });
  },

  deleteByIdAndUser(id: string, userId: string) {
    return prisma.apiKey.deleteMany({ where: { id, userId } });
  },

  touchLastUsed(id: string) {
    return prisma.apiKey.update({ where: { id }, data: { lastUsedAt: new Date() } });
  },
};
