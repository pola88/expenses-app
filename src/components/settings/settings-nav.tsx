'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

export function SettingsNav() {
  const t = useTranslations('settings');
  const pathname = usePathname();

  const items = [
    // On mobile it doesn't fit in the bottom nav
    { href: '/invoices', label: t('invoicesLabel'), mobileOnly: true },
    { href: '/settings/categories', label: t('categoriesLabel') },
    { href: '/settings/clients', label: t('clientsLabel') },
    { href: '/settings/invoice-items', label: t('invoiceItemsLabel') },
    { href: '/settings/issuer', label: t('issuerLabel') },
    { href: '/settings/household', label: t('householdLabel') },
    { href: '/settings/telegram', label: t('telegramLabel') },
    { href: '/settings/api', label: t('apiLabel') },
    { href: '/settings/account', label: t('accountLabel') },
  ];

  return (
    <nav
      aria-label={t('title')}
      className="-mx-1 flex gap-0.5 overflow-x-auto p-1 md:mx-0 md:flex-col md:p-0"
    >
      {items.map(({ href, label, mobileOnly }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-11 shrink-0 items-center rounded-lg px-3 text-sm md:h-[38px]',
              active
                ? 'bg-card font-semibold shadow-[0_0_0_1px_var(--border)]'
                : 'text-secondary-foreground hover:bg-muted',
              mobileOnly && 'md:hidden'
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
