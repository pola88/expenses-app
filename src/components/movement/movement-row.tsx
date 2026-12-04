'use client';

import { TableCell, TableRow } from '@/components/ui/table';
import type { Movement } from '@/types/movement';
import { cn } from '@/lib/utils';
import { CategoryIcon } from '@/components/category-icon';
import { Initials, getInitials } from '@/components/initials';
import { formatDate } from '@/lib/date';
import { useRowView } from '@/lib/hooks/movement-table/useRow';
import { MovementActions } from './movement-actions';

export function MovementRow({ movement }: { movement: Movement }) {
  const view = useRowView(movement);
  const date = formatDate(movement.date);
  const mobileMeta = [date, view.category, view.meta, getInitials(movement.user.name)]
    .filter(Boolean)
    .join(' · ');

  return (
    <TableRow className="group border-border-soft hover:bg-[#fcfbf9]">
      <TableCell className="hidden w-20 pl-5.5 text-[13px] text-secondary-foreground md:table-cell">
        {date}
      </TableCell>

      {/* max-w-0 + w-full: the column takes the free space and the text is truncated */}
      <TableCell className="w-full max-w-0 py-3 pl-4 md:py-2.5 md:pl-2">
        <div className="flex min-w-0 items-center gap-3">
          <CategoryIcon icon={view.icon} color={view.iconColor} className={view.iconClassName} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-sm font-medium">{view.title}</span>
            <span className="truncate text-xs text-muted-foreground md:hidden">{mobileMeta}</span>
            {view.meta && (
              <span className="hidden truncate text-xs text-muted-foreground md:inline">
                {view.meta}
              </span>
            )}
          </div>
        </div>
      </TableCell>

      <TableCell className="hidden w-36 text-[13px] text-[#4a4945] lg:table-cell">
        {view.category}
      </TableCell>

      <TableCell className="hidden w-14 md:table-cell">
        <Initials name={movement.user.name} />
      </TableCell>

      <TableCell
        className={cn(
          'text-right font-mono text-[13px] font-medium md:text-sm',
          view.amount.className
        )}
      >
        <span className="md:hidden">{view.amount.short}</span>
        <span className="hidden md:inline">{view.amount.value}</span>{' '}
        <span className="block text-[11px] text-muted-foreground md:inline">
          {view.amount.currency}
        </span>
      </TableCell>

      <TableCell className="w-10 pr-3 pl-0 md:pr-4">
        <MovementActions movement={movement} />
      </TableCell>
    </TableRow>
  );
}
