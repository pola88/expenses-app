import { apiHandler, ok } from '@/lib/api';
import { exchangeService } from '@/services/exchange.service';
import { createExchangeSchema } from '@/dtos/exchange.dto';
import { parseScope } from '@/lib/scope';

export const GET = apiHandler(async (req, ctx) => {
  const { searchParams } = new URL(req.url);
  const filters = {
    from: searchParams.get('from') ? new Date(searchParams.get('from')!) : undefined,
    to: searchParams.get('to') ? new Date(searchParams.get('to')!) : undefined,
  };
  return ok(await exchangeService.list(parseScope(searchParams.get('scope')), ctx, filters));
});

export const POST = apiHandler(async (req, ctx) => {
  const input = createExchangeSchema.parse(await req.json());
  return ok(await exchangeService.create(input, ctx), 201);
});
