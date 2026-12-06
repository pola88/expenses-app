'use client';

import { useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useApiKeys, useRevokeApiKey } from '@/actions/settings';
import { EmptyState } from '@/components/empty-state';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { ApiKeyForm } from '@/components/settings/api-key-form';
import { ApiKeyRow } from '@/components/settings/api-key-row';
import { CopyButton } from '@/components/settings/copy-button';
import { SettingsCard, SettingsSection } from '@/components/settings/settings-section';
import { Button } from '@/components/ui/button';
import type { CreatedApiKey } from '@/types/api-key';

const noopSubscribe = () => () => {};

const CODE_CLASS =
  'min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-[9px] border bg-sidebar px-3 font-mono text-sm leading-[38px]';

export default function ApiPage() {
  const t = useTranslations('settings.api');
  const [created, setCreated] = useState<CreatedApiKey | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const { apiKeys, isLoading, isError } = useApiKeys();

  const revoke = useRevokeApiKey({
    onSuccess: () => toast.success(t('revoked')),
    onSettled: () => setConfirmRevokeId(null),
  });

  // Empty on the server, real origin on the client, without a hydration mismatch
  const origin = useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => ''
  );
  const curl = `curl -H "Authorization: Bearer ${created?.key ?? '<API_KEY>'}" ${origin}/api/v1/summary`;

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <SettingsSection title={t('title')} description={t('description')}>
        <SettingsCard>
          <ApiKeyForm onCreated={setCreated} />
        </SettingsCard>

        {created && (
          <div className="flex flex-col gap-2.5 rounded-2xl border border-income/40 bg-card p-4 md:rounded-[14px]">
            <p className="text-sm font-medium">{t('createdTitle', { name: created.name })}</p>
            <p className="text-[13px] text-secondary-foreground">{t('createdWarning')}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <code className={CODE_CLASS}>{created.key}</code>
              <CopyButton text={created.key} />
            </div>
            <Button
              variant="outline"
              size="row"
              onClick={() => setCreated(null)}
              className="h-10 self-end md:h-8"
            >
              {t('done')}
            </Button>
          </div>
        )}

        {isLoading ? (
          <RowsSkeleton />
        ) : isError ? (
          <EmptyState title={t('loadError')} description={t('loadErrorDescription')} />
        ) : apiKeys.length === 0 ? (
          <EmptyState title={t('empty')} description={t('emptyDescription')} />
        ) : (
          <SettingsCard>
            <ul className="divide-y divide-border-soft">
              {apiKeys.map((apiKey) => (
                <ApiKeyRow
                  key={apiKey.id}
                  apiKey={apiKey}
                  confirming={confirmRevokeId === apiKey.id}
                  revoking={revoke.isPending}
                  onAskRevoke={() => setConfirmRevokeId(apiKey.id)}
                  onRevoke={() => revoke.mutate(apiKey.id)}
                  onCancelRevoke={() => setConfirmRevokeId(null)}
                />
              ))}
            </ul>
          </SettingsCard>
        )}
      </SettingsSection>

      <SettingsSection title={t('usageTitle')} description={t('usageDescription')}>
        <div className="flex flex-col gap-2 sm:flex-row">
          <code className={CODE_CLASS}>{curl}</code>
          <CopyButton text={curl} />
        </div>
      </SettingsSection>
    </div>
  );
}
