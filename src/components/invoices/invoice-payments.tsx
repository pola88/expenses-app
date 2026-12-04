'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useDeletePayment } from '@/actions/invoices';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { SettingsCard, SettingsSection } from '@/components/settings/settings-section';
import { Button } from '@/components/ui/button';
import { ResponsiveModal } from '@/components/ui/responsive-modal';
import { formatFullDate } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import type { Invoice, InvoicePayment } from '@/types/invoice';
import { PaymentForm } from './payment-form';

export function InvoicePayments({ invoice }: { invoice: Invoice }) {
  const t = useTranslations('invoices.payments');
  const tCommon = useTranslations('common');
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<InvoicePayment | null>(null);
  const [deleteIncome, setDeleteIncome] = useState(false);
  const remove = useDeletePayment(invoice.id, () => toast.success(t('deleted')));

  const askDelete = (payment: InvoicePayment) => {
    setDeleteIncome(false);
    setDeleting(payment);
  };

  return (
    <SettingsSection
      wide
      title={t('title')}
      action={
        invoice.state !== 'paid' && (
          <Button size="md" onClick={() => setAdding(true)}>
            <Plus /> {t('add')}
          </Button>
        )
      }
    >
      <SettingsCard>
        {invoice.payments.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">{t('empty')}</p>
        ) : (
          <ul className="divide-y divide-border-soft">
            {invoice.payments.map((payment) => (
              <li key={payment.id} className="flex items-center gap-3 py-2.5">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm">{formatFullDate(payment.date)}</span>
                  <span className="text-xs text-muted-foreground">
                    {payment.incomeId ? t('withIncome') : t('withoutIncome')}
                  </span>
                </span>
                <span className="font-mono text-sm">
                  {formatMoney(payment.amount, invoice.currency)}
                </span>
                <Button
                  variant="outline"
                  size="row"
                  className="h-10 md:h-[30px]"
                  disabled={remove.isPending}
                  onClick={() => askDelete(payment)}
                >
                  {tCommon('delete')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>

      <ResponsiveModal open={adding} onOpenChange={setAdding} title={t('add')}>
        <PaymentForm
          invoice={invoice}
          onSuccess={() => {
            setAdding(false);
            toast.success(t('added'));
          }}
        />
      </ResponsiveModal>

      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={() => setDeleting(null)}
          title={t('deleteTitle')}
          description={t('deleteDescription')}
          confirmLabel={tCommon('delete')}
          onConfirm={() => remove.mutate({ paymentId: deleting.id, deleteIncome })}
        >
          {deleting.incomeCreated && deleting.incomeId && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={deleteIncome}
                onChange={(e) => setDeleteIncome(e.target.checked)}
              />
              {t('deleteIncome')}
            </label>
          )}
        </ConfirmDialog>
      )}
    </SettingsSection>
  );
}
