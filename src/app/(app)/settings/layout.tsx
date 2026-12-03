import { getTranslations } from 'next-intl/server';
import { PageContainer, PageHeader } from '@/components/page-header';
import { SettingsNav } from '@/components/settings/settings-nav';

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('settings');

  return (
    <PageContainer>
      <PageHeader title={t('title')} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:grid-cols-[200px_minmax(0,1fr)] md:gap-7">
        <SettingsNav />
        {children}
      </div>
    </PageContainer>
  );
}
