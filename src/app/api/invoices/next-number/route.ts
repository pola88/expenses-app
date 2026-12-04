import { apiHandler, ok } from '@/lib/api';
import { nextNumberSchema } from '@/dtos/invoice.dto';
import { invoiceService } from '@/services/invoice.service';

export const GET = apiHandler(async (req, { householdId, userId }) => {
  const { date, invoiceId } = nextNumberSchema.parse(
    Object.fromEntries(new URL(req.url).searchParams)
  );
  return ok({ number: await invoiceService.getNextNumber(date, invoiceId, householdId, userId) });
});
