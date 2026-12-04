'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { AmountField } from '@/components/quick-add/amount-field';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { invoiceItemSchema, type InvoiceItemInput } from '@/dtos/invoice.dto';
import type { InvoiceItem } from '@/types/invoice';

type InvoiceItemFormProps = {
  defaultValues?: InvoiceItem;
  onSubmit: (data: InvoiceItemInput) => void;
  isPending: boolean;
};

export function InvoiceItemForm({ defaultValues, onSubmit, isPending }: InvoiceItemFormProps) {
  const t = useTranslations('settings.invoiceItems');
  const tCommon = useTranslations('common');
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<InvoiceItemInput>({
    resolver: zodResolver(invoiceItemSchema),
    defaultValues: {
      description: defaultValues?.description ?? '',
      rate: defaultValues?.rate ?? '',
      currency: defaultValues?.currency ?? 'USD',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <AmountField
        label={t('rate')}
        registration={register('rate')}
        error={errors.rate && t('invalidRate')}
        currency={watch('currency')}
        onCurrencyChange={(v) => setValue('currency', v)}
      />
      <Field
        label={t('itemDescription')}
        htmlFor="description"
        error={errors.description && t('required')}
      >
        <Input {...register('description')} id="description" />
      </Field>
      <Button type="submit" size="xl" disabled={isPending}>
        {isPending ? tCommon('saving') : tCommon('save')}
      </Button>
    </form>
  );
}
