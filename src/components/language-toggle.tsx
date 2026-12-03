'use client';

import { useLocale, useTranslations } from 'next-intl';
import { setLocale } from '@/actions/locale';
import { MyToggle } from '@/components/toggle';

const LANGUAGES = [
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'English' },
];

export function LanguageToggle() {
  const locale = useLocale();
  const t = useTranslations('settings');

  return (
    <MyToggle label={t('language')} items={LANGUAGES} currentValue={locale} onChange={setLocale} />
  );
}
