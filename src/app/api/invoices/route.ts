import { apiHandler, ok } from '@/lib/api';
import { createInvoiceSchema } from '@/dtos/invoice.dto';
import { invoiceService } from '@/services/invoice.service';

export const GET = apiHandler(async (req, { householdId }) => {
  const templates = new URL(req.url).searchParams.get('templates') === 'true';
  return ok(
    templates
      ? await invoiceService.listTemplates(householdId)
      : await invoiceService.list(householdId)
  );
});

export const POST = apiHandler(async (req, { householdId, userId }) => {
  const input = createInvoiceSchema.parse(await req.json());
  return ok(await invoiceService.create(input, householdId, userId), 201);
});
