import { apiHandler, ok } from '@/lib/api';
import { recurringActiveSchema } from '@/dtos/invoice.dto';
import { invoiceService } from '@/services/invoice.service';

type Params = { params: Promise<{ id: string }> };

export const PATCH = (req: Request, { params }: Params) =>
  apiHandler(async (req, { householdId }) => {
    const { id } = await params;
    const { active } = recurringActiveSchema.parse(await req.json());
    return ok(await invoiceService.setRecurringActive(id, active, householdId));
  })(req);
