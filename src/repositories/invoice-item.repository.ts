import { prisma } from '@/lib/prisma';
import type { InvoiceItemInput } from '@/dtos/invoice.dto';

export const invoiceItemRepository = {
  findByHousehold(householdId: string) {
    return prisma.invoiceItem.findMany({
      where: { householdId },
      orderBy: { description: 'asc' },
    });
  },

  findById(id: string, householdId: string) {
    return prisma.invoiceItem.findFirst({ where: { id, householdId } });
  },

  create(data: InvoiceItemInput & { householdId: string }) {
    return prisma.invoiceItem.create({ data });
  },

  update(
    id: string,
    householdId: string,
    data: Partial<InvoiceItemInput> | { archivedAt: Date | null }
  ) {
    return prisma.invoiceItem.update({ where: { id, householdId }, data });
  },
};
