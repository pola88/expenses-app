'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useGetDebts, useGetSettlements } from '@/actions/debts';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney } from '@/lib/money';
import { monthBounds, parseMonthParam } from '@/lib/month';
import { useDebtLines, type DebtLine } from '@/lib/hooks/useDebtLines';
import { SettleDialog } from './settle-dialog';
import { SettlementList } from './settlement-list';

/** What each member owes the user or the user owes them, from shared movements. */
export function DebtsCard() {
  const t = useTranslations('debts');
  const searchParams = useSearchParams();
  const { from, to } = monthBounds(parseMonthParam(searchParams.get('month')));
  const { debts, isLoading } = useGetDebts();
  const { settlements } = useGetSettlements(from.toISOString(), to.toISOString());
  const lines = useDebtLines(debts);
  const [settling, setSettling] = useState<DebtLine | null>(null);

  if (isLoading) return <Skeleton className="h-16 rounded-xl" />;
  if (lines.length === 0 && settlements.length === 0) return null;

  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-card p-4 md:px-6">
      <h2 className="text-sm font-semibold">{t('title')}</h2>
      {lines.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('allSettled')}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {lines.map((line) => {
            const name = line.name ?? t('someone');
            const amount = formatMoney(line.amount, line.currency);
            return (
              <li key={`${line.userId}-${line.currency}`} className="flex items-center gap-3">
                <span className="min-w-0 flex-1 text-sm">
                  {line.owesMe
                    ? t.rich('owesYou', { name, amount, b: (c) => <strong>{c}</strong> })
                    : t.rich('youOwe', { name, amount, b: (c) => <strong>{c}</strong> })}
                </span>
                <Button variant="outline" size="row" onClick={() => setSettling(line)}>
                  {t('settle')}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <SettlementList settlements={settlements} />
      <SettleDialog line={settling} onClose={() => setSettling(null)} />
    </section>
  );
}
