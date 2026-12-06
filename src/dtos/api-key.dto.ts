import { z } from 'zod';

// Messages are i18n keys under `settings.api.errors`
export const createApiKeySchema = z.object({
  name: z.string().trim().min(1, 'required').max(50, 'tooLong'),
});

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
