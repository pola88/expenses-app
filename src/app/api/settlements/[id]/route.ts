import { apiHandler, ok } from '@/lib/api';
import { settlementService } from '@/services/settlement.service';

type Params = { params: Promise<{ id: string }> };

export const DELETE = (req: Request, { params }: Params) =>
  apiHandler(async (_, ctx) => {
    const { id } = await params;
    await settlementService.delete(id, ctx);
    return ok({ deleted: true });
  })(req);
