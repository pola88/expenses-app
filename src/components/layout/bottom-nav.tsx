'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { useNavItems } from '@/lib/hooks/useNavItems';
import { cn } from '@/lib/utils';
import { useQuickAdd } from '../quick-add/quick-add-provider';

export function BottomNav() {
  const { openQuickAdd } = useQuickAdd();
  const t = useTranslations('nav');
  const items = useNavItems().filter((item) => !item.desktopOnly);

  return (
    <nav className="grid grid-cols-[1fr_1fr_64px_1fr_1fr] items-center border-t bg-background px-3.5 pt-2 pb-[max(env(safe-area-inset-bottom),12px)]">
      {items.map(({ href, shortLabel, active }, i) => (
        <Fragment key={href}>
          {i === 2 && (
            <button
              type="button"
              onClick={() => openQuickAdd()}
              aria-label={t('addMovement')}
              className="flex size-13 items-center justify-center justify-self-center rounded-2xl bg-primary text-primary-foreground"
            >
              <Plus className="size-6" />
            </button>
          )}
          <Link
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-12 flex-col items-center justify-center gap-1 text-[11px] font-medium',
              active ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            <span
              aria-hidden="true"
              className={cn('h-[3px] w-4.5 rounded-sm', active && 'bg-primary')}
            />
            {shortLabel}
          </Link>
        </Fragment>
      ))}
    </nav>
  );
}
