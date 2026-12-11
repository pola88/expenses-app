'use client';

import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useGetAllExchanges } from '@/actions/api-calls';
import { AddButton } from '@/components/dashboard/add-button';
import { EmptyState } from '@/components/empty-state';
import { ExchangeTable } from '@/components/exchanges/exchange-table';
import { MovementList } from '@/components/movement/movement-list';
import { PageContainer, PageHeader } from '@/components/page-header';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { StatCards } from '@/components/stat-cards';
import { ScopeSwitch } from '@/components/scope-switch';
import { Pagination } from '@/components/ui/pagination';
import { PAGE_SIZE } from '@/lib/constants';
import { useExchangeTotals } from '@/lib/hooks/useExchangeTotals';
import { useScope } from '@/lib/hooks/useScope';
import { formatAmount, formatRate } from '@/lib/money';

export default function CambiosPage() {
  const t = useTranslations('exchanges');
  const [page, setPage] = useState(0);
  const { scope } = useScope();
  const { exchanges, isLoading } = useGetAllExchanges(scope);
  const { sold, bought, averageRate } = useExchangeTotals(exchanges);

  const sorted = useMemo(
    () => [...exchanges].sort((a, b) => b.date.localeCompare(a.date)),
    [exchanges]
  );
  const currentPage = Math.min(page, Math.max(Math.ceil(sorted.length / PAGE_SIZE) - 1, 0));
  const paginated = sorted.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  return (
    <PageContainer>
      <PageHeader title={t('title')} action={<AddButton label={t('add')} type="exchange" />} />

      <ScopeSwitch />

      {isLoading ? (
        <RowsSkeleton />
      ) : sorted.length === 0 ? (
        <EmptyState title={t('empty')} description={t('emptyCta')} />
      ) : (
        <>
          <StatCards
            className="grid-flow-row divide-x-0 divide-y md:grid-flow-col md:divide-x md:divide-y-0"
            items={[
              { label: t('usdSold'), value: formatAmount(sold) },
              { label: t('usdBought'), value: formatAmount(bought) },
              { label: t('averageRate'), value: averageRate ? formatRate(averageRate) : '—' },
            ]}
          />
          <div className="hidden md:block">
            <ExchangeTable exchanges={paginated} />
          </div>
          <div className="md:hidden">
            <MovementList movements={paginated} />
          </div>
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            totalItems={sorted.length}
            onPageChange={setPage}
          />
          <p className="text-[13px] text-muted-foreground">{t('noEditNote')}</p>
        </>
      )}
    </PageContainer>
  );
}
