import { apiHandler, ok } from '@/lib/api';
import { getDebts } from '@/services/debt.service';

export const GET = apiHandler(async (_, ctx) => ok(await getDebts(ctx)));
