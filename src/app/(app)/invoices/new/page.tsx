'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { InvoiceForm } from '@/components/invoices/invoice-form';
import { PageContainer, PageHeader } from '@/components/page-header';

export default function NewInvoicePage() {
  const t = useTranslations('invoices');
  const router = useRouter();

  return (
    <PageContainer>
      <PageHeader title={t('new')} />
      <InvoiceForm onSaved={(invoice) => router.replace(`/invoices/${invoice.id}`)} />
    </PageContainer>
  );
}
