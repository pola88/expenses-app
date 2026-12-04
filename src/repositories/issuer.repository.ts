import { prisma } from '@/lib/prisma';
import type { IssuerInput } from '@/dtos/invoice.dto';

export const issuerRepository = {
  findByUser(userId: string) {
    return prisma.issuerProfile.findUnique({ where: { userId } });
  },

  upsert(userId: string, data: IssuerInput) {
    return prisma.issuerProfile.upsert({
      where: { userId },
      create: { ...data, userId },
      update: data,
    });
  },
};
