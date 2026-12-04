import { clientRepository } from '@/repositories/client.repository';
import type { ClientInput } from '@/dtos/invoice.dto';
import { NotFoundError } from '@/lib/errors';

export const clientService = {
  list(householdId: string) {
    return clientRepository.findByHousehold(householdId);
  },

  async getById(id: string, householdId: string) {
    const client = await clientRepository.findById(id, householdId);
    if (!client) throw new NotFoundError('Cliente no encontrado');
    return client;
  },

  create(input: ClientInput, householdId: string) {
    return clientRepository.create({ ...input, householdId });
  },

  async update(id: string, input: ClientInput, householdId: string) {
    await this.getById(id, householdId);
    return clientRepository.update(id, householdId, input);
  },

  async setArchived(id: string, archived: boolean, householdId: string) {
    await this.getById(id, householdId);
    return clientRepository.update(id, householdId, { archivedAt: archived ? new Date() : null });
  },
};
