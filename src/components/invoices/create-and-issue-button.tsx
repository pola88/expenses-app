import { useState } from 'react';
import Link from 'next/link';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { useIssuer } from '@/actions/invoices';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import type { InvoiceFormValues } from './invoice-form';

type CreateAndIssueButtonProps = {
  form: UseFormReturn<InvoiceFormValues>;
  disabled: boolean;
  onConfirm: (values: InvoiceFormValues) => void;
};

export function CreateAndIssueButton({ form, disabled, onConfirm }: CreateAndIssueButtonProps) {
  const t = useTranslations('invoices');
  const { issuer, isLoading } = useIssuer();
  const [values, setValues] = useState<InvoiceFormValues | null>(null);
  const missingIssuer = !isLoading && !issuer;

  return (
    <>
      <Button
        type="button"
        size="md"
        disabled={disabled || isLoading || missingIssuer}
        onClick={form.handleSubmit((data) => setValues(data))}
      >
        {t('form.createAndIssue')}
      </Button>
      {missingIssuer && (
        <Link href="/settings/issuer" className="self-center text-xs text-destructive underline">
          {t('form.issuerRequired')}
        </Link>
      )}
      {values && (
        <ConfirmDialog
          open
          onOpenChange={() => setValues(null)}
          title={t('actions.issue.title')}
          description={t('actions.issue.description')}
          confirmLabel={t('actions.issue.label')}
          onConfirm={() => onConfirm(values)}
        />
      )}
    </>
  );
}
