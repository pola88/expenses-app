import { prisma } from '@/lib/prisma';
import type { ClientInput } from '@/dtos/invoice.dto';

export const clientRepository = {
  findByHousehold(householdId: string) {
    return prisma.client.findMany({ where: { householdId }, orderBy: { name: 'asc' } });
  },

  findById(id: string, householdId: string) {
    return prisma.client.findFirst({ where: { id, householdId } });
  },

  create(data: ClientInput & { householdId: string }) {
    return prisma.client.create({ data });
  },

  update(
    id: string,
    householdId: string,
    data: Partial<ClientInput> | { archivedAt: Date | null }
  ) {
    return prisma.client.update({ where: { id, householdId }, data });
  },
};
