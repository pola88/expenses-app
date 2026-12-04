import { invoiceItemRepository } from '@/repositories/invoice-item.repository';
import type { InvoiceItemInput } from '@/dtos/invoice.dto';
import { NotFoundError } from '@/lib/errors';

export const invoiceItemService = {
  list(householdId: string) {
    return invoiceItemRepository.findByHousehold(householdId);
  },

  async getById(id: string, householdId: string) {
    const item = await invoiceItemRepository.findById(id, householdId);
    if (!item) throw new NotFoundError('Ítem no encontrado');
    return item;
  },

  create(input: InvoiceItemInput, householdId: string) {
    return invoiceItemRepository.create({ ...input, householdId });
  },

  async update(id: string, input: InvoiceItemInput, householdId: string) {
    await this.getById(id, householdId);
    return invoiceItemRepository.update(id, householdId, input);
  },

  async setArchived(id: string, archived: boolean, householdId: string) {
    await this.getById(id, householdId);
    return invoiceItemRepository.update(id, householdId, {
      archivedAt: archived ? new Date() : null,
    });
  },
};
