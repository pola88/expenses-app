'use client';

import Decimal from 'decimal.js';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { AmountLine } from './ammount-line';
import type { WalletSummary } from '@/services/wallet.service';
import { apiFetch } from '@/lib/fetch';
import { useSearchParams } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { walletKeys } from '@/lib/query-keys';
import type { Scope } from '@/lib/scope';

type Currency = 'USD' | 'ARS';

type CurrencyStatementProps = {
  currency: Currency;
  scope: Scope;
  /** Summary already computed on the server for the selected month. */
  initialData?: WalletSummary;
};

export const CurrencyStatement = ({ currency, scope, initialData }: CurrencyStatementProps) => {
  const searchParams = useSearchParams();
  const month = searchParams.get('month') ?? undefined;

  const { data, isLoading } = useQuery<WalletSummary>({
    queryKey: walletKeys.month(scope, month),
    queryFn: () => {
      const params = new URLSearchParams({ scope, ...(month && { month }) });
      return apiFetch<WalletSummary>(`/api/wallet?${params}`);
    },
    initialData,
    staleTime: 30_000,
  });

  const t = useTranslations('dashboard.monthSummary');
  if (isLoading || !data) {
    return <Skeleton className="h-24 rounded-xl" />;
  }

  const { incomes, expenses, exchanges, settlements, net } = data.month;
  const settled = new Decimal(settlements[currency]);

  return (
    <div className="mt-2 flex flex-col gap-1">
      <div className="flex flex-row gap-1 lg:flex-col">
        <AmountLine label={t('incomeRow')} amount={new Decimal(incomes[currency])} />
        <AmountLine label={t('expenseRow')} amount={new Decimal(expenses[currency]).neg()} />
        <AmountLine label={t('exchangeRow')} amount={new Decimal(exchanges[currency])} />
        {!settled.isZero() && <AmountLine label={t('settlementRow')} amount={settled} />}
      </div>
      <AmountLine
        className="mt-1 border-t pt-2"
        label={t('result')}
        amount={new Decimal(net[currency])}
        strong
        forceFullLine
      />
    </div>
  );
};
