import { prisma } from '@/lib/prisma';

export const userRepository = {
  findPasswordHash(id: string) {
    return prisma.user.findUnique({ where: { id }, select: { passwordHash: true } });
  },

  updatePasswordHash(id: string, passwordHash: string) {
    return prisma.user.update({ where: { id }, data: { passwordHash }, select: { id: true } });
  },
};
