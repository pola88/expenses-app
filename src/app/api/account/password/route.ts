import { apiHandler, ok } from '@/lib/api';
import { changePasswordSchema } from '@/dtos/auth.dto';
import { accountService } from '@/services/account.service';

export const PATCH = apiHandler(async (req, { userId }) => {
  const input = changePasswordSchema.parse(await req.json());
  await accountService.changePassword(userId, input);
  return ok({ ok: true });
});
