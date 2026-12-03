'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { Movement } from '@/types/movement';
import { EmptyState } from '@/components/empty-state';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MovementRow } from './movement-row';

type MovementListProps = {
  movements: Movement[];
  title?: string;
  /** Reemplaza el mensaje de lista vacía. */
  empty?: { title: string; description: string };
  /** Rendered inside the card, below the table (e.g. pagination). */
  footer?: ReactNode;
};

export function MovementList({ movements, title, empty, footer }: MovementListProps) {
  const t = useTranslations('dashboard');

  if (movements.length === 0) {
    return (
      <EmptyState
        title={empty?.title ?? t('noMovements')}
        description={empty?.description ?? t('noMovementsCta')}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-card md:rounded-[14px]">
      {title && <h2 className="px-4 pt-4 pb-2 text-sm font-semibold md:px-5.5">{title}</h2>}

      <Table>
        <TableHeader className="hidden text-xs md:table-header-group [&_th]:font-medium [&_th]:text-muted-foreground">
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-5.5">{t('table.date')}</TableHead>
            <TableHead>{t('table.description')}</TableHead>
            <TableHead className="hidden lg:table-cell">{t('table.category')}</TableHead>
            <TableHead>{t('table.who')}</TableHead>
            <TableHead className="text-right">{t('table.amount')}</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {movements.map((m) => (
            <MovementRow key={m.id} movement={m} />
          ))}
        </TableBody>
      </Table>

      {footer && <div className="border-t px-4 py-3 md:px-5.5">{footer}</div>}
    </div>
  );
}
