'use client';

import { signOut } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

export function LogoutButton() {
  const t = useTranslations('settings');

  return (
    <Button
      variant="outline"
      size="md"
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="h-11 self-start font-medium text-expense hover:text-expense md:h-[38px]"
    >
      {t('logout')}
    </Button>
  );
}
