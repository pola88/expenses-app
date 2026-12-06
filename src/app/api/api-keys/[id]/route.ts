import { apiHandler, ok } from '@/lib/api';
import { apiKeyService } from '@/services/api-key.service';

type Params = { params: Promise<{ id: string }> };

export const DELETE = (req: Request, { params }: Params) =>
  apiHandler(async (_, { userId }) => {
    const { id } = await params;
    await apiKeyService.revoke(id, userId);
    return ok({ deleted: true });
  })(req);
