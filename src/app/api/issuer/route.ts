import { apiHandler, ok } from '@/lib/api';
import { issuerSchema } from '@/dtos/invoice.dto';
import { issuerService } from '@/services/issuer.service';

export const GET = apiHandler(async (_, { userId }) => ok(await issuerService.get(userId)));

export const PUT = apiHandler(async (req, { userId }) => {
  const input = issuerSchema.parse(await req.json());
  return ok(await issuerService.save(userId, input));
});
