import { apiHandler, ok } from '@/lib/api';
import { expenseService } from '@/services/expense.service';
import { updateExpenseSchema } from '@/dtos/expense.dto';

type Params = { params: Promise<{ id: string }> };

export const GET = (req: Request, { params }: Params) =>
  apiHandler(async (_, ctx) => {
    const { id } = await params;
    return ok(await expenseService.getById(id, ctx));
  })(req);

export const PATCH = (req: Request, { params }: Params) =>
  apiHandler(async (req, ctx) => {
    const { id } = await params;
    const input = updateExpenseSchema.parse(await req.json());
    return ok(await expenseService.update(id, input, ctx));
  })(req);

export const DELETE = (req: Request, { params }: Params) =>
  apiHandler(async (_, ctx) => {
    const { id } = await params;
    await expenseService.delete(id, ctx);
    return ok({ deleted: true });
  })(req);
