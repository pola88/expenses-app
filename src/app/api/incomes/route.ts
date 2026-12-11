import { apiHandler, ok } from '@/lib/api';
import { incomeService } from '@/services/income.service';
import { createIncomeSchema } from '@/dtos/income.dto';
import { parseScope } from '@/lib/scope';

export const GET = apiHandler(async (req, ctx) => {
  const { searchParams } = new URL(req.url);
  const scope = parseScope(searchParams.get('scope'));

  if (searchParams.get('templates') === 'true') {
    return ok(await incomeService.listTemplates(scope, ctx));
  }

  const filters = {
    from: searchParams.get('from') ? new Date(searchParams.get('from')!) : undefined,
    to: searchParams.get('to') ? new Date(searchParams.get('to')!) : undefined,
  };
  return ok(await incomeService.list(scope, ctx, filters));
});

export const POST = apiHandler(async (req, ctx) => {
  const input = createIncomeSchema.parse(await req.json());
  return ok(await incomeService.create(input, ctx), 201);
});
