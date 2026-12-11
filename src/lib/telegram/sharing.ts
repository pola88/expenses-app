import type { TelegramLink } from '@prisma/client';
import type { HouseholdCtx } from '@/lib/scope';

const TAG = /(^|\s)#hogar(?=\s|$)/i;

/** `#hogar` anywhere in the text loads the movement as shared. Returns the text without it. */
export function takeSharedTag(text: string) {
  return { shared: TAG.test(text), text: text.replace(TAG, ' ').replace(/\s+/g, ' ').trim() };
}

export const linkCtx = (link: TelegramLink): HouseholdCtx => ({
  userId: link.userId,
  householdId: link.householdId,
});
