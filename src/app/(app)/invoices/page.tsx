'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useInvoices, useInvoiceTemplates } from '@/actions/invoices';
import { EmptyState } from '@/components/empty-state';
import { InvoiceList } from '@/components/invoices/invoice-list';
import { PageContainer, PageHeader } from '@/components/page-header';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { MyToggle } from '@/components/toggle';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { PAGE_SIZE } from '@/lib/constants';
import { INVOICE_FILTERS, useInvoiceFilter } from '@/lib/hooks/useInvoiceFilter';

type View = 'invoices' | 'monthly';

export default function InvoicesPage() {
  const t = useTranslations('invoices');
  const [view, setView] = useState<View>('invoices');
  const [page, setPage] = useState(0);
  const { invoices, isLoading: loadingInvoices } = useInvoices();
  const { templates, isLoading: loadingTemplates } = useInvoiceTemplates();
  const { filter, setFilter, filtered } = useInvoiceFilter(invoices);

  const monthly = view === 'monthly';
  const isLoading = monthly ? loadingTemplates : loadingInvoices;
  const items = monthly ? templates : filtered;
  const currentPage = Math.min(page, Math.max(Math.ceil(items.length / PAGE_SIZE) - 1, 0));

  return (
    <PageContainer>
      <PageHeader
        title={t('title')}
        action={
          <Button size="md" asChild>
            <Link href="/invoices/new">
              <Plus /> {t('new')}
            </Link>
          </Button>
        }
      >
        <MyToggle
          label={t('view')}
          currentValue={view}
          items={[
            { value: 'invoices', label: t('title') },
            { value: 'monthly', label: t('monthly') },
          ]}
          onChange={(v: View) => {
            setView(v);
            setPage(0);
          }}
        />
      </PageHeader>

      {!monthly && (
        <div className="overflow-x-auto">
          <MyToggle
            label={t('filter')}
            currentValue={filter}
            items={INVOICE_FILTERS.map((value) => ({ value, label: t(`filters.${value}`) }))}
            onChange={(v) => {
              setFilter(v);
              setPage(0);
            }}
          />
        </div>
      )}

      {isLoading ? (
        <RowsSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          title={monthly ? t('emptyMonthly') : t('empty')}
          description={monthly ? t('emptyMonthlyCta') : t('emptyCta')}
        />
      ) : (
        <>
          <InvoiceList
            invoices={items.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)}
          />
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            totalItems={items.length}
            onPageChange={setPage}
          />
        </>
      )}
    </PageContainer>
  );
}
