'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useGetHousehold } from '@/actions/api-calls';
import { Brand } from '@/components/brand';
import { Initials } from '@/components/initials';
import { useNavItems } from '@/lib/hooks/useNavItems';
import { cn } from '@/lib/utils';

type Props = {
  user: { name: string; email: string };
};

export function Sidebar({ user }: Props) {
  const t = useTranslations('nav');
  const items = useNavItems();
  const { household } = useGetHousehold();

  return (
    <aside className="flex h-full w-56 flex-col gap-0.5 border-r bg-sidebar px-3 py-5">
      <div className="px-2 pb-5">
        <Brand name={household?.name ?? t('appName')} />
      </div>

      <nav className="flex flex-col gap-0.5">
        {items.map(({ href, label, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
              active
                ? 'bg-card font-medium text-foreground shadow-[0_0_0_1px_var(--border)]'
                : 'text-secondary-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <span
              aria-hidden="true"
              className={cn('size-1.5 rounded-full', active ? 'bg-primary' : 'bg-[#c9c6bf]')}
            />
            {label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto border-t pt-3.5">
        <Link
          href="/settings/account"
          className="flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-muted"
        >
          <Initials name={user.name || user.email} size="md" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[13px] font-medium">{user.name || user.email}</span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}
