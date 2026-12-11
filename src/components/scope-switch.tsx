'use client';

import { useTranslations } from 'next-intl';
import { MyToggle } from '@/components/toggle';
import { useScope } from '@/lib/hooks/useScope';
import type { Scope } from '@/lib/scope';

/** Personal or household view. Lives in the URL, so it survives month changes and reloads. */
export function ScopeSwitch() {
  const t = useTranslations('scope');
  const { scope, setScope } = useScope();
  const items: { value: Scope; label: string }[] = [
    { value: 'personal', label: t('personal') },
    { value: 'household', label: t('household') },
  ];
  return <MyToggle label={t('label')} items={items} currentValue={scope} onChange={setScope} />;
}
