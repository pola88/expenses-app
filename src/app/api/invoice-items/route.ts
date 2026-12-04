import { apiHandler, ok } from '@/lib/api';
import { invoiceItemSchema } from '@/dtos/invoice.dto';
import { invoiceItemService } from '@/services/invoice-item.service';

export const GET = apiHandler(async (_, { householdId }) =>
  ok(await invoiceItemService.list(householdId))
);

export const POST = apiHandler(async (req, { householdId }) => {
  const input = invoiceItemSchema.parse(await req.json());
  return ok(await invoiceItemService.create(input, householdId), 201);
});
