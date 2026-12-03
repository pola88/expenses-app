'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useToggleRecurring } from '@/actions/movements';
import { useQuickAdd } from '@/components/quick-add/quick-add-provider';
import { StatCards } from '@/components/stat-cards';
import { MyToggle } from '@/components/toggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useIsDesktop } from '@/lib/hooks/useIsDesktop';
import { useRecurringFilter, useRecurringSummary } from '@/lib/hooks/useRecurring';
import type { RecurringFilter } from '@/lib/hooks/useRecurring';
import type { RecurringTemplate, RecurringType } from '@/types/movement';
import { RecurringEditModal } from './recurring-edit-modal';
import { RecurringRow } from './recurring-row';

type RecurringPanelProps = {
  type: RecurringType;
  templates: RecurringTemplate[];
  summary: ReturnType<typeof useRecurringSummary>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function RecurringPanel({
  type,
  templates,
  summary,
  open,
  onOpenChange,
}: RecurringPanelProps) {
  const t = useTranslations('recurringTransaction');
  const isDesktop = useIsDesktop();
  const { openQuickAdd } = useQuickAdd();
  const [editing, setEditing] = useState<RecurringTemplate | null>(null);
  const { filter, setFilter, query, setQuery, filtered } = useRecurringFilter(templates);
  const toggle = useToggleRecurring((active) =>
    toast.success(active ? t('resumedToast') : t('pausedToast'))
  );

  const filters: { value: RecurringFilter; label: string }[] = [
    { value: 'active', label: t('filterActive', { count: summary.active }) },
    { value: 'paused', label: t('filterPaused', { count: summary.paused }) },
    { value: 'all', label: t('filterAll', { count: summary.total }) },
  ];

  const handleNew = () => {
    onOpenChange(false);
    openQuickAdd({ type, recurring: true });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isDesktop ? 'right' : 'bottom'}
        className="gap-0 data-[side=bottom]:h-[88%] data-[side=bottom]:rounded-t-3xl data-[side=right]:w-[540px] data-[side=right]:max-w-full data-[side=right]:sm:max-w-full"
      >
        <SheetHeader className="gap-3.5 border-b px-4.5 pt-5 pb-3.5 md:gap-4 md:px-6 md:pb-4">
          <div className="flex flex-col gap-0.5 pr-10">
            <SheetTitle className="text-lg font-semibold">{t(type)}</SheetTitle>
            <SheetDescription className="text-[13px]">{t('panelDescription')}</SheetDescription>
          </div>
          <StatCards
            className="rounded-[10px] bg-background md:rounded-[10px] md:[&_dd]:text-lg"
            items={[
              { label: `${t('perMonth')} · ARS`, value: summary.ARS },
              { label: `${t('perMonth')} · USD`, value: summary.USD },
            ]}
          />
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
            <MyToggle
              label={t('filterLabel')}
              items={filters}
              currentValue={filter}
              onChange={setFilter}
              fullWidth={!isDesktop}
            />
            <Input
              type="search"
              aria-label={t('search')}
              placeholder={type === 'expense' ? t('searchExpense') : t('searchIncome')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="md:h-9"
            />
          </div>
        </SheetHeader>

        <ul className="min-h-0 flex-1 divide-y divide-border-soft overflow-y-auto px-4.5 md:px-6">
          {filtered.map((template) => (
            <RecurringRow
              key={template.id}
              template={template}
              disabled={toggle.isPending}
              onEdit={() => setEditing(template)}
              onToggle={() => toggle.mutate(template)}
            />
          ))}
          {filtered.length === 0 && (
            <li className="flex flex-col gap-1.5 py-12 text-center">
              <span className="text-sm font-medium">{t('emptyTitle')}</span>
              <span className="text-[13px] text-muted-foreground">{t('emptyDescription')}</span>
            </li>
          )}
        </ul>

        <div className="border-t px-4.5 pt-3 pb-7.5 md:px-6 md:py-4">
          <Button size="xl" className="w-full" onClick={handleNew}>
            <Plus /> {type === 'expense' ? t('newExpense') : t('newIncome')}
          </Button>
        </div>
      </SheetContent>

      <RecurringEditModal template={editing} onClose={() => setEditing(null)} />
    </Sheet>
  );
}
