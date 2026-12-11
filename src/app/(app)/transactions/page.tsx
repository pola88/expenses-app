'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { useGetExchanges, useGetExpenses, useGetIncomes } from '@/actions/api-calls';
import { AddButton } from '@/components/dashboard/add-button';
import { MovementList } from '@/components/movement/movement-list';
import { PageContainer, PageHeader } from '@/components/page-header';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { MyToggle } from '@/components/toggle';
import { ScopeSwitch } from '@/components/scope-switch';
import { RecurringTransactions } from '@/components/transactions/recurring-transactions';
import { Totals } from '@/components/transactions/totals';
import { MonthNavigator } from '@/components/ui/month-navigator';
import { Pagination } from '@/components/ui/pagination';

import { PAGE_SIZE } from '@/lib/constants';
import { useTransactions } from '@/lib/hooks/useTransactions';
import { useScope } from '@/lib/hooks/useScope';
import { parseMonthParam, monthBounds } from '@/lib/month';
import type { FilterType, FilterCurrency } from '@/types/transaction-page';

export default function TransactionsPage() {
  const t = useTranslations('movements');
  const searchParams = useSearchParams();
  const [type, setType] = useState<FilterType>(
    searchParams.get('type') === 'income' ? 'income' : 'all'
  );
  const [currency, setCurrency] = useState<FilterCurrency>('all');
  const [page, setPage] = useState(0);

  const selectedMonth = parseMonthParam(searchParams.get('month'));
  const { from: fromDate, to: toDate } = monthBounds(selectedMonth);
  const from = fromDate.toISOString();
  const to = toDate.toISOString();

  const { scope } = useScope();
  const { expenses, isLoading: loadingE } = useGetExpenses(from, to, scope);
  const { incomes, isLoading: loadingI } = useGetIncomes(from, to, scope);
  const { exchanges, isLoading: loadingX } = useGetExchanges(from, to, scope);

  const isLoading = loadingE || loadingI || loadingX;
  const { movements, currencyFilters, typeFilters } = useTransactions({
    currency,
    type,
    expenses,
    incomes,
    exchanges,
  });

  // After changing month or deleting, the current page may no longer exist
  const lastPage = Math.max(Math.ceil(movements.length / PAGE_SIZE) - 1, 0);
  const currentPage = Math.min(page, lastPage);
  const paginated = movements.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const setTypeAndReset = (value: FilterType) => {
    setType(value);
    setPage(0);
  };
  const setCurrencyAndReset = (value: FilterCurrency) => {
    setCurrency(value);
    setPage(0);
  };

  return (
    <PageContainer>
      <PageHeader title={t('title')} action={<AddButton />}>
        <MonthNavigator compact />
      </PageHeader>

      <ScopeSwitch />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <MyToggle
          label={t('typeFilter')}
          currentValue={type}
          items={typeFilters}
          onChange={setTypeAndReset}
          className="w-full md:w-fit [&>*]:flex-1 md:[&>*]:flex-none"
        />
        <div className="flex flex-1 items-center justify-between">
          <MyToggle
            label={t('currencyFilter')}
            currentValue={currency}
            items={currencyFilters}
            onChange={setCurrencyAndReset}
          />
          {!isLoading && (
            <span className="text-[13px] text-muted-foreground">
              {t('count', { count: movements.length })}
            </span>
          )}
        </div>
      </div>

      {!isLoading && <Totals type={type} movements={movements} />}

      {(type === 'expense' || type === 'income') && (
        <RecurringTransactions key={type} type={type} />
      )}

      {isLoading ? (
        <RowsSkeleton />
      ) : (
        <MovementList
          movements={paginated}
          empty={{ title: t('emptyTitle'), description: t('emptyDescription') }}
          footer={
            <Pagination
              page={currentPage}
              pageSize={PAGE_SIZE}
              totalItems={movements.length}
              onPageChange={setPage}
            />
          }
        />
      )}
    </PageContainer>
  );
}
