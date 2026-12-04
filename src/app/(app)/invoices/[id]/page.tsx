'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useInvoice } from '@/actions/invoices';
import { EmptyState } from '@/components/empty-state';
import { InvoiceActions } from '@/components/invoices/invoice-actions';
import { InvoiceDetail } from '@/components/invoices/invoice-detail';
import { InvoiceForm } from '@/components/invoices/invoice-form';
import { InvoicePayments } from '@/components/invoices/invoice-payments';
import { InvoiceStateBadge } from '@/components/invoices/invoice-state-badge';
import { PageContainer, PageHeader } from '@/components/page-header';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { Button } from '@/components/ui/button';

export default function InvoicePage() {
  const t = useTranslations('invoices');
  const { id } = useParams<{ id: string }>();
  const { invoice, isLoading } = useInvoice(id);

  if (!invoice) {
    return (
      <PageContainer>
        {isLoading ? (
          <RowsSkeleton />
        ) : (
          <EmptyState title={t('notFound')} description={t('notFoundCta')} />
        )}
      </PageContainer>
    );
  }

  const title = invoice.isRecurring ? t('monthlyTitle') : (invoice.number ?? t('draftTitle'));

  return (
    <PageContainer>
      <PageHeader title={title}>
        {(invoice.number || invoice.state !== 'draft') && (
          <InvoiceStateBadge state={invoice.state} />
        )}
      </PageHeader>
      {invoice.state === 'draft' ? (
        <>
          {!invoice.issuer && (
            <p className="text-sm text-destructive">
              {t('missingIssuer', { name: invoice.user.name ?? '' })}{' '}
              <Link href="/settings/issuer" className="underline">
                {t('goToIssuer')}
              </Link>
            </p>
          )}
          <InvoiceForm
            key={invoice.id}
            invoice={invoice}
            onSaved={() => toast.success(t('saved'))}
            actions={(dirty) => <InvoiceActions invoice={invoice} disabled={dirty} />}
          />
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Button size="md" asChild>
              <a href={`/api/invoices/${id}/pdf`} target="_blank" rel="noreferrer">
                {t('viewPdf')}
              </a>
            </Button>
            <InvoiceActions invoice={invoice} />
          </div>
          <InvoiceDetail invoice={invoice} />
          {invoice.state !== 'cancelled' && <InvoicePayments invoice={invoice} />}
        </>
      )}
    </PageContainer>
  );
}
