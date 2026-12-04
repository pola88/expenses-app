import { issuerRepository } from '@/repositories/issuer.repository';
import type { IssuerInput } from '@/dtos/invoice.dto';

export const issuerService = {
  get(userId: string) {
    return issuerRepository.findByUser(userId);
  },

  save(userId: string, input: IssuerInput) {
    return issuerRepository.upsert(userId, input);
  },
};
