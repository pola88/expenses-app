import { apiHandler, ok } from '@/lib/api';
import { invoiceService } from '@/services/invoice.service';

type Params = { params: Promise<{ id: string }> };

export const GET = (req: Request, { params }: Params) =>
  apiHandler(async (_, ctx) => {
    const { id } = await params;
    return ok(await invoiceService.listLinkableIncomes(id, ctx));
  })(req);
