import { apiHandler, ok } from '@/lib/api';
import { categoryRepository } from '@/repositories/category.repository';
import { monthBounds, parseMonthParam } from '@/lib/month';
import { accessWhere } from '@/lib/scope';
import { z } from 'zod';

const createCategorySchema = z.object({
  name: z.string().min(1).max(50),
  icon: z.string().min(1),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

export const GET = apiHandler(async (req, ctx) => {
  const { searchParams } = new URL(req.url);
  if (searchParams.get('usage') === 'true') {
    return ok(
      await categoryRepository.findWithUsage(
        ctx.householdId,
        accessWhere(ctx),
        monthBounds(parseMonthParam())
      )
    );
  }
  return ok(await categoryRepository.findByHousehold(ctx.householdId));
});

export const POST = apiHandler(async (req, { householdId }) => {
  const input = createCategorySchema.parse(await req.json());
  return ok(await categoryRepository.create({ ...input, householdId }), 201);
});
