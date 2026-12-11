import { apiHandler, ok } from '@/lib/api';
import { exchangeService } from '@/services/exchange.service';

type Params = { params: Promise<{ id: string }> };

export const GET = (req: Request, { params }: Params) =>
  apiHandler(async (_, ctx) => {
    const { id } = await params;
    return ok(await exchangeService.getById(id, ctx));
  })(req);

export const DELETE = (req: Request, { params }: Params) =>
  apiHandler(async (_, ctx) => {
    const { id } = await params;
    await exchangeService.delete(id, ctx);
    return ok({ deleted: true });
  })(req);
