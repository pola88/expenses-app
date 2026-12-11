'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useGetRecurringTransactions } from '@/actions/api-calls';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useRecurringSummary } from '@/lib/hooks/useRecurring';
import { useScope } from '@/lib/hooks/useScope';
import type { RecurringType } from '@/types/movement';
import { RecurringPanel } from './recurring-panel';

export const RecurringTransactions = ({ type }: { type: RecurringType }) => {
  const t = useTranslations('recurringTransaction');
  const [open, setOpen] = useState(false);
  const { scope } = useScope();
  const { templates, isLoading } = useGetRecurringTransactions(type, scope);
  const summary = useRecurringSummary(templates);

  if (isLoading) return <Skeleton className="h-14 rounded-xl" />;
  if (templates.length === 0) return null;

  const counts = [
    t('activeCount', { count: summary.active }),
    summary.paused > 0 && t('pausedCount', { count: summary.paused }),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      {/* Desktop: one line with a button */}
      <div className="hidden flex-wrap items-center gap-x-3.5 gap-y-2 rounded-xl border bg-sidebar py-2.5 pr-3 pl-4 text-[13px] whitespace-nowrap text-secondary-foreground md:flex lg:flex-nowrap">
        <span className="font-semibold text-foreground">{t(type)}</span>
        <span>{counts}</span>
        <Divider />
        <span>
          {t('perMonth')} <Amount value={summary.ARS} currency="ARS" /> +{' '}
          <Amount value={summary.USD} currency="USD" />
        </span>
        <Divider />
        <span className="hidden min-w-0 flex-1 truncate lg:block">
          {summary.preview}
          {summary.more > 0 && ` ${t('more', { count: summary.more })}`}
        </span>
        <Button variant="outline" size="row" className="ml-auto" onClick={() => setOpen(true)}>
          {t('manage')}
        </Button>
      </div>

      {/* Mobile: the whole row is tappable */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-[60px] w-full items-center gap-3 rounded-[14px] border bg-sidebar py-2.5 pr-3 pl-4 text-left md:hidden"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm font-semibold">{t(type)}</span>
          <span className="text-xs text-secondary-foreground">{counts}</span>
          <span className="truncate text-xs text-secondary-foreground">
            <span className="font-mono">
              {summary.ARS} ARS + {summary.USD} USD
            </span>{' '}
            {t('perMonthShort')}
          </span>
        </span>
        <span className="shrink-0 text-[13px] font-medium">{t('manage')} ›</span>
      </button>

      <RecurringPanel
        key={type}
        type={type}
        templates={templates}
        summary={summary}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
};

const Divider = () => <span aria-hidden="true" className="h-4 w-px shrink-0 bg-input" />;

const Amount = ({ value, currency }: { value: string; currency: string }) => (
  <span className="font-mono">
    <span className="font-medium text-foreground">{value}</span>{' '}
    <span className="text-[11px]">{currency}</span>
  </span>
);
