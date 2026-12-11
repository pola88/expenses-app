import { z } from 'zod';

export const splitSchema = z
  .array(
    z.object({
      userId: z.string().min(1),
      percent: z.string().regex(/^\d{1,3}(\.\d{1,2})?$/, 'Porcentaje inválido'),
    })
  )
  .min(1);

/**
 * Personal or shared. A shared movement is split between members (equal parts if `split`
 * is not sent) and can be loaded already settled. `householdId` always comes from the session.
 */
export const sharingFields = {
  shared: z.boolean().default(false),
  split: splitSchema.optional(),
  settled: z.boolean().default(false),
};
