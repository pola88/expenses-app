import { getTranslations } from 'next-intl/server';
import { LogoutButton } from '@/components/auth/logout-button';
import { Initials } from '@/components/initials';
import { LanguageToggle } from '@/components/language-toggle';
import { ChangePasswordForm } from '@/components/settings/change-password-form';
import { SettingsCard, SettingsSection } from '@/components/settings/settings-section';
import { requireHousehold } from '@/lib/session';

export default async function AccountPage() {
  const [session, t] = await Promise.all([requireHousehold(), getTranslations('settings')]);
  const { name, email } = session.user;

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <SettingsSection title={t('accountLabel')}>
        <SettingsCard className="divide-y divide-border-soft">
          <div className="flex items-center gap-3 py-4">
            <Initials name={name || email || null} size="lg" />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[15px] font-medium">{name}</span>
              <span className="truncate text-[13px] text-muted-foreground">{email}</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 py-3.5">
            <span className="text-sm">{t('language')}</span>
            <LanguageToggle />
          </div>
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title={t('password.title')} description={t('password.description')}>
        <SettingsCard>
          <ChangePasswordForm />
        </SettingsCard>
      </SettingsSection>
      <LogoutButton />
    </div>
  );
}
