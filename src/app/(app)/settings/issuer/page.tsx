'use client';

import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useIssuer, useSaveIssuer } from '@/actions/invoices';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { PartyForm } from '@/components/settings/party-form';
import { SettingsCard, SettingsSection } from '@/components/settings/settings-section';

export default function IssuerPage() {
  const t = useTranslations('settings.issuer');
  const { issuer, isLoading } = useIssuer();
  const save = useSaveIssuer(() => toast.success(t('saved')));

  return (
    <SettingsSection title={t('title')} description={t('description')}>
      {isLoading ? (
        <RowsSkeleton />
      ) : (
        <SettingsCard className="py-4 md:py-5">
          <PartyForm
            defaultValues={issuer ?? undefined}
            emailRequired
            onSubmit={(data) => save.mutate(data)}
            isPending={save.isPending}
          />
        </SettingsCard>
      )}
    </SettingsSection>
  );
}
