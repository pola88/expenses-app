'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { createExpenseSchema, type CreateExpenseInput } from '@/dtos/expense.dto';
import { useSaveMovement } from '@/actions/movements';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { dayOfMonth, todayInput } from '@/lib/date';
import { AmountField } from './amount-field';
import { CategoryPicker } from './category-picker';
import { RecurrenceFields } from './recurrence-fields';
import { SharingFields } from './sharing-fields';

export type ExpenseFormValues = Omit<CreateExpenseInput, 'date'> & { date: string };

type Props = {
  onSuccess: () => void;
  editId?: string;
  initialValues?: ExpenseFormValues;
  defaultRecurring?: boolean;
  /** Starts as shared, e.g. when opened from the household view. */
  defaultShared?: boolean;
  /** Only who loaded it can change whether it is shared. */
  scopeLocked?: boolean;
};

export function ExpenseForm({
  onSuccess,
  editId,
  initialValues,
  defaultRecurring = false,
  defaultShared = false,
  scopeLocked,
}: Props) {
  const t = useTranslations('quickAdd.expense');
  const tCommon = useTranslations('common');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: initialValues ?? {
      currency: 'ARS',
      isRecurring: defaultRecurring,
      recurringDay: defaultRecurring ? dayOfMonth(todayInput()) : undefined,
      date: todayInput(),
      shared: defaultShared,
      settled: false,
    },
  });
  const save = useSaveMovement<ExpenseFormValues>('expense', { editId, onSuccess });
  const [currency, categoryId, date, isRecurring, recurringDay, amount, shared, split, settled] =
    watch([
      'currency',
      'categoryId',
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
      <Field label={t('category')} error={errors.categoryId && t('categoryRequired')}>
        <CategoryPicker
          value={categoryId}
          onChange={(id) => setValue('categoryId', id, { shouldValidate: true })}
        />
      </Field>
      <Field
        label={t('description')}
        htmlFor="description"
        note={tCommon('optional')}
        error={errors.description?.message}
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
        kind="expense"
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
