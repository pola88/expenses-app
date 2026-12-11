import { getTranslations } from 'next-intl/server';
import { requireHousehold } from '@/lib/session';
import { getWalletSummary, getRecentMovements } from '@/services/wallet.service';
import { BalanceCard } from '@/components/dashboard/balance';
import { MovementList } from '@/components/movement/movement-list';
import { ExpensesByCategory } from '@/components/dashboard/expenses-by-category';
import { MonthlyEvolution } from '@/components/dashboard/monthly-evolution';
import { MonthNavigator } from '@/components/ui/month-navigator';
import { parseMonthParam, monthBounds } from '@/lib/month';
import { Suspense } from 'react';
import { CurrencySwitch } from '@/components/dashboard/currency-switch';
import { CurrencyProvider } from '@/components/currency-provider';
import { PageContainer } from '@/components/page-header';
import { AddButton } from '@/components/dashboard/add-button';
import { DebtsCard } from '@/components/dashboard/debts-card';
import { ScopeSwitch } from '@/components/scope-switch';
import { parseScope } from '@/lib/scope';

type Props = { searchParams: Promise<{ month?: string; scope?: string }> };

export default async function DashboardPage({ searchParams }: Props) {
  const session = await requireHousehold();
  const ctx = { userId: session.user.id, householdId: session.user.householdId };
  const t = await getTranslations('dashboard');

  const { month: monthParam, scope: scopeParam } = await searchParams;
  const selectedMonth = parseMonthParam(monthParam);
  const scope = parseScope(scopeParam ?? null);

  const { from, to } = monthBounds(selectedMonth);

  const [summary, movements] = await Promise.all([
    getWalletSummary(scope, ctx, selectedMonth),
    getRecentMovements(scope, ctx, 10, { from, to }),
  ]);

  return (
    <PageContainer>
      <section className="flex items-center justify-between">
        <Suspense>
          <MonthNavigator />
        </Suspense>
        <AddButton />
      </section>
      <Suspense>
        <ScopeSwitch />
      </Suspense>
      <section className="flex flex-col divide-y rounded-xl border bg-card lg:flex-row lg:divide-x lg:divide-y-0">
        <BalanceCard currency="USD" scope={scope} initialData={summary} />
        <BalanceCard currency="ARS" scope={scope} initialData={summary} />
      </section>

      {scope === 'personal' && <DebtsCard />}

      <section>
        <CurrencyProvider>
          <div className="justify-content flex pb-4">
            <h2 className="mb-3 flex-1 text-base font-semibold tracking-widest">{t('analysis')}</h2>
            <CurrencySwitch />
          </div>

          <div className="flex flex-col gap-4 lg:flex-row">
            <Suspense>
              <ExpensesByCategory />
            </Suspense>
            <MonthlyEvolution />
          </div>
        </CurrencyProvider>
      </section>

      <section>
        <MovementList title={t('lastMovements')} movements={movements} />
      </section>
    </PageContainer>
  );
}
