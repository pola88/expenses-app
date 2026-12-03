'use client';

import { useTranslations } from 'next-intl';
import { useGetHousehold } from '@/actions/api-calls';
import { Initials } from '@/components/initials';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { CopyButton } from './copy-button';
import { SettingsCard, SettingsSection } from './settings-section';

export function HouseholdPanel({ currentUserId }: { currentUserId: string }) {
  const t = useTranslations('settings.household');
  const { household, isLoading } = useGetHousehold();

  if (isLoading) return <RowsSkeleton />;
  if (!household) return <p className="text-sm text-muted-foreground">{t('loadError')}</p>;

  return (
    <SettingsSection title={household.name} description={t('description')}>
      <SettingsCard className="flex flex-col gap-2.5 py-4.5">
        <h3 className="text-sm font-semibold">{t('inviteTitle')}</h3>
        <p className="text-[13px] text-secondary-foreground">{t('inviteDescription')}</p>
        <div className="flex gap-2">
          <code className="min-w-0 flex-1 truncate rounded-[9px] border bg-sidebar px-3 font-mono text-[13px] leading-[38px]">
            {household.id}
          </code>
          <CopyButton text={household.id} />
        </div>
      </SettingsCard>

      <SettingsCard className="py-1.5">
        <h3 className="pt-3 pb-1.5 text-sm font-semibold">
          {t('members', { count: household.members.length })}
        </h3>
        <ul className="divide-y divide-border-soft">
          {household.members.map(({ id, name, email }) => (
            <li key={id} className="flex items-center gap-3 py-3">
              <Initials name={name ?? email} size="md" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{name ?? t('noName')}</span>
                <span className="truncate text-xs text-muted-foreground">{email}</span>
              </div>
              {id === currentUserId && (
                <span className="rounded-[5px] border px-1.5 py-0.5 text-xs text-secondary-foreground">
                  {t('you')}
                </span>
              )}
            </li>
          ))}
        </ul>
      </SettingsCard>
    </SettingsSection>
  );
}
