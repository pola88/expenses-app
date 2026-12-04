import { apiHandler, ok } from '@/lib/api';
import { invoiceService } from '@/services/invoice.service';

type Params = { params: Promise<{ id: string; paymentId: string }> };

export const DELETE = (req: Request, { params }: Params) =>
  apiHandler(async (req, { householdId }) => {
    const { id, paymentId } = await params;
    const deleteIncome = new URL(req.url).searchParams.get('deleteIncome') === 'true';
    await invoiceService.deletePayment(id, paymentId, deleteIncome, householdId);
    return ok({ deleted: true });
  })(req);
