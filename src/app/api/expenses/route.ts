import { apiHandler, ok } from '@/lib/api';
import { expenseService } from '@/services/expense.service';
import { createExpenseSchema } from '@/dtos/expense.dto';
import { parseScope } from '@/lib/scope';

export const GET = apiHandler(async (req, ctx) => {
  const { searchParams } = new URL(req.url);
  const scope = parseScope(searchParams.get('scope'));
  if (searchParams.get('templates') === 'true') {
    return ok(await expenseService.listTemplates(scope, ctx));
  }
  const filters = {
    categoryId: searchParams.get('categoryId') ?? undefined,
    currency: (searchParams.get('currency') as 'ARS' | 'USD') ?? undefined,
    from: searchParams.get('from') ? new Date(searchParams.get('from')!) : undefined,
    to: searchParams.get('to') ? new Date(searchParams.get('to')!) : undefined,
  };
  return ok(await expenseService.list(scope, ctx, filters));
});

export const POST = apiHandler(async (req, ctx) => {
  const input = createExpenseSchema.parse(await req.json());
  return ok(await expenseService.create(input, ctx), 201);
});
