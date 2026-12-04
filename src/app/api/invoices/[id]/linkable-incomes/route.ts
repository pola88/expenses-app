import { apiHandler, ok } from '@/lib/api';
import { invoiceService } from '@/services/invoice.service';

type Params = { params: Promise<{ id: string }> };

export const GET = (req: Request, { params }: Params) =>
  apiHandler(async (_, { householdId }) => {
    const { id } = await params;
    return ok(await invoiceService.listLinkableIncomes(id, householdId));
  })(req);
