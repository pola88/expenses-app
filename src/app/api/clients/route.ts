import { apiHandler, ok } from '@/lib/api';
import { clientSchema } from '@/dtos/invoice.dto';
import { clientService } from '@/services/client.service';

export const GET = apiHandler(async (_, { householdId }) =>
  ok(await clientService.list(householdId))
);

export const POST = apiHandler(async (req, { householdId }) => {
  const input = clientSchema.parse(await req.json());
  return ok(await clientService.create(input, householdId), 201);
});
