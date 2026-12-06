import { apiKeyHandler, ok } from '@/lib/api';
import { parseMonthParam } from '@/lib/month';
import { publicSummaryQuerySchema } from '@/dtos/public-summary.dto';
import { getPublicSummary } from '@/services/public-summary.service';

export const GET = apiKeyHandler(async (req, { householdId }) => {
  const { searchParams } = new URL(req.url);
  const { month } = publicSummaryQuerySchema.parse({
    month: searchParams.get('month') ?? undefined,
  });
  const res = ok(await getPublicSummary(householdId, parseMonthParam(month)));
  res.headers.set('Cache-Control', 'no-store');
  return res;
});
