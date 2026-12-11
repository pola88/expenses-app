import { z } from 'zod';

export const createSettlementSchema = z.object({
  fromUserId: z.string().min(1),
  toUserId: z.string().min(1),
  amount: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Monto inválido')
    .refine((v) => !/^0+(\.0+)?$/.test(v), 'El monto tiene que ser mayor a 0'),
  currency: z.enum(['ARS', 'USD']),
  date: z.coerce.date(),
});

export type CreateSettlementInput = z.infer<typeof createSettlementSchema>;
