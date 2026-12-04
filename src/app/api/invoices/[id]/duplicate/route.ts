import { apiHandler, ok } from '@/lib/api';
import { duplicateInvoiceSchema } from '@/dtos/invoice.dto';
import { invoiceService } from '@/services/invoice.service';

type Params = { params: Promise<{ id: string }> };

export const POST = (req: Request, { params }: Params) =>
  apiHandler(async (req, { householdId, userId }) => {
    const { id } = await params;
    const { date } = duplicateInvoiceSchema.parse(await req.json());
    return ok(await invoiceService.duplicate(id, householdId, userId, date), 201);
  })(req);
