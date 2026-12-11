import { apiHandler, ok } from '@/lib/api';
import { getCategoryBreakdown } from '@/services/wallet.service';
import { parseScope } from '@/lib/scope';

export const GET = apiHandler(async (req, ctx) => {
  const { searchParams } = new URL(req.url);
  const monthParam = searchParams.get('month');
  const ref = monthParam ? new Date(`${monthParam}-01T00:00:00Z`) : new Date();

  return ok(await getCategoryBreakdown(parseScope(searchParams.get('scope')), ctx, ref));
});
