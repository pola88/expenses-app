import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

/** Navegación principal, compartida por el menú lateral y el inferior. */
export const useNavItems = () => {
  const t = useTranslations('nav');
  const pathname = usePathname();

  return [
    { href: '/', label: t('home'), shortLabel: t('home') },
    { href: '/transactions', label: t('movements'), shortLabel: t('movements') },
    { href: '/exchanges', label: t('exchanges'), shortLabel: t('exchanges') },
    { href: '/invoices', label: t('invoices'), shortLabel: t('invoices'), desktopOnly: true },
    { href: '/settings', label: t('settings'), shortLabel: t('config') },
  ].map((item) => ({
    desktopOnly: false,
    ...item,
    active: item.href === '/' ? pathname === '/' : pathname.startsWith(item.href),
  }));
};
