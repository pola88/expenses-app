import { apiHandler, ok } from '@/lib/api';
import { createPaymentSchema } from '@/dtos/invoice.dto';
import { invoiceService } from '@/services/invoice.service';

type Params = { params: Promise<{ id: string }> };

export const POST = (req: Request, { params }: Params) =>
  apiHandler(async (req, { householdId, userId }) => {
    const { id } = await params;
    const input = createPaymentSchema.parse(await req.json());
    await invoiceService.addPayment(id, input, householdId, userId);
    return ok({ created: true }, 201);
  })(req);
