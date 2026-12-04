'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useInvoiceAction, type InvoiceAction } from '@/actions/invoices';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import type { Invoice } from '@/types/invoice';

const CONFIRM: InvoiceAction[] = ['issue', 'cancel', 'delete'];
const DESTRUCTIVE: InvoiceAction[] = ['cancel', 'delete'];

function availableActions({ isRecurring, recurringActive, state, payments }: Invoice) {
  const actions: InvoiceAction[] = [];
  if (isRecurring) return actions.concat(recurringActive ? 'pause' : 'resume', 'delete');
  if (state === 'draft') return actions.concat('issue', 'duplicate', 'delete');
  if (state === 'cancelled' || payments.length > 0) return actions.concat('duplicate');
  return actions.concat('duplicate', 'cancel');
}

type InvoiceActionsProps = {
  invoice: Invoice;
  /** Con cambios sin guardar no se puede emitir ni duplicar. */
  disabled?: boolean;
};

export function InvoiceActions({ invoice, disabled }: InvoiceActionsProps) {
  const t = useTranslations('invoices.actions');
  const router = useRouter();
  const [confirming, setConfirming] = useState<InvoiceAction | null>(null);
  const run = useInvoiceAction(invoice.id, (action, result) => {
    toast.success(t(`${action}.done`));
    if (action === 'delete') router.replace('/invoices');
    if (action === 'duplicate' && result) router.push(`/invoices/${result.id}`);
  });

  return (
    <>
      {availableActions(invoice).map((action) => (
        <Button
          key={action}
          type="button"
          size="md"
          variant={DESTRUCTIVE.includes(action) ? 'destructive' : 'outline'}
          disabled={run.isPending || (disabled && action !== 'delete')}
          onClick={() => (CONFIRM.includes(action) ? setConfirming(action) : run.mutate(action))}
        >
          {t(`${action}.label`)}
        </Button>
      ))}
      {confirming && (
        <ConfirmDialog
          open
          onOpenChange={() => setConfirming(null)}
          title={t(`${confirming}.title`)}
          description={t(`${confirming}.description`)}
          confirmLabel={t(`${confirming}.label`)}
          onConfirm={() => run.mutate(confirming)}
        />
      )}
    </>
  );
}
