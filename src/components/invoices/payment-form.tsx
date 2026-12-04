'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useAddPayment, useLinkableIncomes } from '@/actions/invoices';
import { AmountField } from '@/components/quick-add/amount-field';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { createPaymentSchema } from '@/dtos/invoice.dto';
import { formatFullDate, todayInput } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import type { Invoice } from '@/types/invoice';

type Values = {
  amount: string;
  date: string;
  /** Vacío hasta que se elige: así nunca se duplica un ingreso sin querer. */
  incomeMode: '' | 'create' | 'link' | 'none';
  incomeId?: string;
};

type PaymentFormProps = { invoice: Invoice; onSuccess: () => void };

export function PaymentForm({ invoice, onSuccess }: PaymentFormProps) {
  const t = useTranslations('invoices.payments');
  const tCommon = useTranslations('common');
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(createPaymentSchema),
    defaultValues: { amount: invoice.balance, date: todayInput(), incomeMode: '' },
    shouldUnregister: true,
  });
  const mode = watch('incomeMode');
  const { incomes, isLoading } = useLinkableIncomes(invoice.id, mode === 'link');
  const add = useAddPayment(invoice.id, onSuccess);

  return (
    <form onSubmit={handleSubmit((data) => add.mutate(data))} className="flex flex-col gap-4">
      <AmountField
        label={t('amount')}
        registration={register('amount')}
        error={errors.amount && t('invalidAmount')}
        currency={invoice.currency}
      />
      <Field label={t('date')} htmlFor="paymentDate" error={errors.date && t('invalidDate')}>
        <Input {...register('date')} id="paymentDate" type="date" />
      </Field>
      <Field
        label={t('incomeMode')}
        htmlFor="incomeMode"
        error={errors.incomeMode && t('incomeModeRequired')}
      >
        <NativeSelect {...register('incomeMode')} id="incomeMode">
          <option value="">{t('choose')}</option>
          <option value="create">{t('modes.create')}</option>
          <option value="link">{t('modes.link')}</option>
          <option value="none">{t('modes.none')}</option>
        </NativeSelect>
      </Field>
      {mode === 'link' && !isLoading && (
        <Field
          label={t('income')}
          htmlFor="incomeId"
          error={errors.incomeId && t('incomeRequired')}
        >
          <NativeSelect {...register('incomeId')} id="incomeId">
            <option value="">{incomes.length ? t('choose') : t('noIncomes')}</option>
            {incomes.map((income) => (
              <option key={income.id} value={income.id}>
                {formatFullDate(income.date)} · {income.description} ·{' '}
                {formatMoney(income.amount, income.currency)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <Button type="submit" size="xl" disabled={add.isPending}>
        {add.isPending ? tCommon('saving') : t('save')}
      </Button>
    </form>
  );
}
