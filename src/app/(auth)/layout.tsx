import { getTranslations } from 'next-intl/server';
import { Brand } from '@/components/brand';
import { LanguageToggle } from '@/components/language-toggle';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('nav');

  return (
    <div className="flex min-h-dvh flex-col bg-sidebar">
      <header className="flex items-center justify-between gap-3 px-4.5 py-4 md:px-6 md:py-5">
        <Brand name={t('appName')} />
        <LanguageToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4.5 pb-12">{children}</main>
    </div>
  );
}
