import { apiHandler, ok } from '@/lib/api';
import { updateInvoiceSchema } from '@/dtos/invoice.dto';
import { invoiceService } from '@/services/invoice.service';

type Params = { params: Promise<{ id: string }> };

export const GET = (req: Request, { params }: Params) =>
  apiHandler(async (_, { householdId }) => {
    const { id } = await params;
    return ok(await invoiceService.getById(id, householdId));
  })(req);

export const PATCH = (req: Request, { params }: Params) =>
  apiHandler(async (req, { householdId }) => {
    const { id } = await params;
    const input = updateInvoiceSchema.parse(await req.json());
    return ok(await invoiceService.update(id, input, householdId));
  })(req);

export const DELETE = (req: Request, { params }: Params) =>
  apiHandler(async (_, { householdId }) => {
    const { id } = await params;
    await invoiceService.delete(id, householdId);
    return ok({ deleted: true });
  })(req);
