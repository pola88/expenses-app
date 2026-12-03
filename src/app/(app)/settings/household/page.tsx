import { requireHousehold } from '@/lib/session';
import { HouseholdPanel } from '@/components/settings/household-panel';

export default async function HouseholdPage() {
  const session = await requireHousehold();
  return <HouseholdPanel currentUserId={session.user.id} />;
}
