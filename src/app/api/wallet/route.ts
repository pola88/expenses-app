import { apiHandler, ok } from '@/lib/api';
import { getWalletSummary } from '@/services/wallet.service';
import { parseScope } from '@/lib/scope';

export const GET = apiHandler(async (req, ctx) => {
  const { searchParams } = new URL(req.url);
  const monthParam = searchParams.get('month');
  const month = monthParam ? new Date(`${monthParam}-01`) : new Date();
  return ok(await getWalletSummary(parseScope(searchParams.get('scope')), ctx, month));
});
