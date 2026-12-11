import { apiHandler, ok } from '@/lib/api';
import { settlementService } from '@/services/settlement.service';
import { createSettlementSchema } from '@/dtos/settlement.dto';

export const GET = apiHandler(async (req, ctx) => {
  const { searchParams } = new URL(req.url);
  const range = {
    from: searchParams.get('from') ? new Date(searchParams.get('from')!) : undefined,
    to: searchParams.get('to') ? new Date(searchParams.get('to')!) : undefined,
  };
  return ok(await settlementService.list(ctx, range));
});

export const POST = apiHandler(async (req, ctx) => {
  const input = createSettlementSchema.parse(await req.json());
  return ok(await settlementService.create(input, ctx), 201);
});
