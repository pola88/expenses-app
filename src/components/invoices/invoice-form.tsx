'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useClients, useCreateAndIssue, useNextNumber, useSaveInvoice } from '@/actions/invoices';
import { SettingsCard } from '@/components/settings/settings-section';
import { MyToggle } from '@/components/toggle';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { createInvoiceSchema } from '@/dtos/invoice.dto';
import { CURRENCY_OPTIONS, MONTH_DAYS } from '@/lib/constants';
import { dayOfMonth, toDateInput, todayInput } from '@/lib/date';
import type { Invoice } from '@/types/invoice';
import type { Currency } from '@/types/movement';
import { CreateAndIssueButton } from './create-and-issue-button';
import { InvoiceLinesField } from './invoice-lines-field';

export type InvoiceFormValues = {
  clientId: string;
  number: string;
  currency: Currency;
  date: string;
  dueDate: string;
  isRecurring: boolean;
  recurringDay: number | null;
  lines: { description: string; quantity: string; rate: string }[];
};

const toValues = (invoice?: Invoice): InvoiceFormValues => ({
  clientId: invoice?.clientId ?? '',
  number: invoice?.number ?? '',
  currency: invoice?.currency ?? 'USD',
  date: invoice ? toDateInput(invoice.date) : todayInput(),
  dueDate: invoice ? toDateInput(invoice.dueDate) : todayInput(),
  isRecurring: invoice?.isRecurring ?? false,
  recurringDay: invoice?.recurringDay ?? null,
  lines: invoice?.lines.map(({ description, quantity, rate }) => ({
    description,
    quantity,
    rate,
  })) ?? [{ description: '', quantity: '1', rate: '' }],
});

type InvoiceFormProps = {
  invoice?: Invoice;
  onSaved: (invoice: Invoice) => void;
  /** Extra buttons. They receive whether there are unsaved changes. */
  actions?: (dirty: boolean) => ReactNode;
};

export function InvoiceForm({ invoice, onSaved, actions }: InvoiceFormProps) {
  const t = useTranslations('invoices.form');
  const tActions = useTranslations('invoices.actions');
  const tCommon = useTranslations('common');
  const { items: clients, isLoading } = useClients();
  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(createInvoiceSchema),
    defaultValues: toValues(invoice),
  });
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty },
  } = form;
  const save = useSaveInvoice(invoice?.id, (saved) => {
    reset(toValues(saved));
    onSaved(saved);
  });
  const createAndIssue = useCreateAndIssue(({ invoice: created, issueError }) => {
    // If issuing fails, the draft is kept and the user is notified
    if (issueError) toast.error(t('issueFailed', { error: issueError }));
    else toast.success(tActions('issue.done'));
    onSaved(created);
  });
  // On create, stays disabled until navigation, so it isn't duplicated
  const busy =
    save.isPending ||
    createAndIssue.isPending ||
    (!invoice && (save.isSuccess || createAndIssue.isSuccess));
  const [currency, isRecurring, date] = watch(['currency', 'isRecurring', 'date']);
  const nextNumber = useNextNumber(date, invoice?.id, !isRecurring);
  const options = clients.filter((c) => !c.archivedAt || c.id === invoice?.clientId);

  return (
    <form onSubmit={handleSubmit((data) => save.mutate(data))} className="flex flex-col gap-4">
      <SettingsCard className="flex flex-col gap-4 py-4 md:py-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label={t('client')}
            htmlFor="clientId"
            error={errors.clientId && t('clientRequired')}
          >
            {/* Mounted once clients are loaded so the selected one is shown */}
            {!isLoading && (
              <NativeSelect {...register('clientId')} id="clientId">
                <option value="">{t('chooseClient')}</option>
                {options.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </NativeSelect>
            )}
            {!isLoading && options.length === 0 && (
              <Link href="/settings/clients" className="text-xs text-primary underline">
                {t('createClient')}
              </Link>
            )}
          </Field>
          <Field label={tCommon('currency')}>
            <MyToggle
              label={tCommon('currency')}
              items={CURRENCY_OPTIONS}
              currentValue={currency}
              onChange={(v) => setValue('currency', v, { shouldDirty: true })}
              mono
              fullWidth
            />
          </Field>
          {!isRecurring && (
            <Field
              label={t('number')}
              note={tCommon('optional')}
              htmlFor="number"
              error={errors.number && t('invalidNumber')}
              className="md:col-span-2"
            >
              <Input
                {...register('number')}
                id="number"
                placeholder={nextNumber}
                autoComplete="off"
                aria-invalid={!!errors.number}
              />
              <p className="text-xs text-muted-foreground">
                {nextNumber ? t('numberHelp', { number: nextNumber }) : t('numberHelpEmpty')}
              </p>
            </Field>
          )}
          <Field label={t('date')} htmlFor="date" error={errors.date && t('invalidDate')}>
            <Input {...register('date')} id="date" type="date" />
          </Field>
          <Field
            label={t('dueDate')}
            htmlFor="dueDate"
            error={errors.dueDate && t('invalidDueDate')}
          >
            <Input {...register('dueDate')} id="dueDate" type="date" />
          </Field>
        </div>

        {!invoice && (
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="isRecurring" className="flex flex-col text-sm">
              {t('repeat')}
              <span className="text-xs text-muted-foreground">{t('repeatHelp')}</span>
            </label>
            <Switch
              id="isRecurring"
              checked={isRecurring}
              onCheckedChange={(checked) => {
                setValue('isRecurring', checked, { shouldDirty: true });
                setValue('recurringDay', checked ? dayOfMonth(date) : null);
              }}
            />
          </div>
        )}
        {isRecurring && (
          <Field label={t('day')} htmlFor="recurringDay">
            <NativeSelect
              {...register('recurringDay', { setValueAs: (v) => parseInt(v, 10) })}
              id="recurringDay"
            >
              {MONTH_DAYS.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
      </SettingsCard>

      <SettingsCard className="py-4 md:py-5">
        <InvoiceLinesField form={form} />
      </SettingsCard>

      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          size="md"
          variant={invoice || isRecurring ? 'default' : 'outline'}
          disabled={busy || (!!invoice && !isDirty)}
        >
          {save.isPending ? tCommon('saving') : invoice ? tCommon('save') : t('create')}
        </Button>
        {!invoice && !isRecurring && (
          <CreateAndIssueButton form={form} disabled={busy} onConfirm={createAndIssue.mutate} />
        )}
        {actions?.(isDirty)}
      </div>
      {actions && isDirty && <p className="text-xs text-muted-foreground">{t('saveFirst')}</p>}
    </form>
  );
}
