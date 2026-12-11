'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { createIncomeSchema, type CreateIncomeInput } from '@/dtos/income.dto';
import { useSaveMovement } from '@/actions/movements';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { dayOfMonth, todayInput } from '@/lib/date';
import { AmountField } from './amount-field';
import { RecurrenceFields } from './recurrence-fields';
import { SharingFields } from './sharing-fields';

export type IncomeFormValues = Omit<CreateIncomeInput, 'date'> & { date: string };

type Props = {
  onSuccess: () => void;
  editId?: string;
  initialValues?: IncomeFormValues;
  defaultRecurring?: boolean;
  /** Starts as shared, e.g. when opened from the household view. */
  defaultShared?: boolean;
  /** Only who loaded it can change whether it is shared. */
  scopeLocked?: boolean;
};

export function IncomeForm({
  onSuccess,
  editId,
  initialValues,
  defaultRecurring = false,
  defaultShared = false,
  scopeLocked,
}: Props) {
  const t = useTranslations('quickAdd.income');
  const tCommon = useTranslations('common');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<IncomeFormValues>({
    resolver: zodResolver(createIncomeSchema),
    defaultValues: initialValues ?? {
      currency: 'ARS',
      isRecurring: defaultRecurring,
      recurringDay: defaultRecurring ? dayOfMonth(todayInput()) : undefined,
      date: todayInput(),
      shared: defaultShared,
      settled: false,
    },
  });
  const save = useSaveMovement<IncomeFormValues>('income', { editId, onSuccess });
  const [currency, date, isRecurring, recurringDay, amount, shared, split, settled] = watch([
    'currency',
    'date',
    'isRecurring',
    'recurringDay',
    'amount',
    'shared',
    'split',
    'settled',
  ]);

  return (
    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="flex flex-col gap-4">
      <AmountField
        label={t('amount')}
        registration={register('amount')}
        error={errors.amount?.message}
        currency={currency}
        onCurrencyChange={(v) => setValue('currency', v)}
      />
      <Field
        label={t('description')}
        htmlFor="description"
        error={errors.description && t('descriptionRequired')}
      >
        <Input
          {...register('description')}
          id="description"
          placeholder={t('descriptionPlaceholder')}
        />
      </Field>
      <RecurrenceFields
        date={date}
        dateRegistration={register('date')}
        isRecurring={isRecurring}
        recurringDay={recurringDay}
        onChange={(recurring, day) => {
          setValue('isRecurring', recurring);
          setValue('recurringDay', day);
        }}
        error={errors.recurringDay?.message}
        startOpen={!!editId || defaultRecurring}
      />
      <SharingFields
        kind="income"
        amount={amount}
        currency={currency}
        value={{ shared, split, settled }}
        onChange={(v) => {
          setValue('shared', v.shared);
          setValue('split', v.split);
          setValue('settled', v.settled);
        }}
        scopeLocked={scopeLocked}
      />
      <Button type="submit" size="xl" disabled={save.isPending}>
        {save.isPending ? tCommon('saving') : editId ? t('saveChanges') : t('saveButton')}
      </Button>
    </form>
  );
}
