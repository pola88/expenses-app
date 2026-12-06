import { apiHandler, ok } from '@/lib/api';
import { createApiKeySchema } from '@/dtos/api-key.dto';
import { apiKeyService } from '@/services/api-key.service';

export const GET = apiHandler(async (_req, { userId }) => ok(await apiKeyService.list(userId)));

export const POST = apiHandler(async (req, { userId }) => {
  const { name } = createApiKeySchema.parse(await req.json());
  return ok(await apiKeyService.create(userId, name), 201);
});
