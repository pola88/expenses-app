'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { createExchangeSchema, type CreateExchangeInput } from '@/dtos/exchange.dto';
import { useSaveMovement } from '@/actions/movements';
import { MyToggle } from '@/components/toggle';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { todayInput } from '@/lib/date';
import { computeExchange } from '@/lib/exchange';
import { AmountField } from './amount-field';
import { ExchangePreview } from './exchange-preview';
import { SharingFields } from './sharing-fields';

type ExchangeFormValues = Omit<CreateExchangeInput, 'date'> & { date: string };

type Props = {
  onSuccess: () => void;
  /** Starts as shared, e.g. when opened from the household view. */
  defaultShared?: boolean;
};

export function ExchangeForm({ onSuccess, defaultShared = false }: Props) {
  const t = useTranslations('quickAdd.exchange');
  const tCommon = useTranslations('common');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ExchangeFormValues>({
    resolver: zodResolver(createExchangeSchema),
    defaultValues: {
      fromCurrency: 'USD',
      toCurrency: 'ARS',
      commissionType: 'pct',
      commissionValue: '0',
      date: todayInput(),
      shared: defaultShared,
      settled: false,
    },
  });
  const save = useSaveMovement<ExchangeFormValues>('exchange', { onSuccess });

  const [
    fromCurrency,
    toCurrency,
    fromAmount,
    exchangeRate,
    commissionType,
    commissionValue,
    shared,
    split,
    settled,
  ] = watch([
    'fromCurrency',
    'toCurrency',
    'fromAmount',
    'exchangeRate',
    'commissionType',
    'commissionValue',
    'shared',
    'split',
    'settled',
  ]);

  const preview = computeExchange({
    fromCurrency,
    fromAmount,
    exchangeRate,
    commissionType,
    commissionValue,
  });
  const receives = preview.receives.toFixed(2);

  useEffect(() => {
    setValue('toAmount', receives);
  }, [receives, setValue]);

  const handleSwap = () => {
    setValue('fromCurrency', toCurrency);
    setValue('toCurrency', fromCurrency);
  };

  const commissionTypes: { value: 'pct' | 'fixed'; label: string }[] = [
    { value: 'pct', label: t('commissionPercent') },
    { value: 'fixed', label: t('commissionFixed') },
  ];

  return (
    <form onSubmit={handleSubmit((d) => save.mutate(d))} className="flex flex-col gap-3.5">
      <AmountField
        label={t('from')}
        registration={register('fromAmount')}
        error={errors.fromAmount?.message}
        currency={fromCurrency}
      />
      <Button
        type="button"
        variant="outline"
        size="row"
        onClick={handleSwap}
        className="h-11 self-center rounded-full px-3 md:h-[30px]"
      >
        {t('invert', { from: fromCurrency, to: toCurrency })}
      </Button>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.3fr_1fr]">
        <Field
          label={t('exchangeRate')}
          htmlFor="exchangeRate"
          note={t('exchangeRateLabel')}
          error={errors.exchangeRate?.message}
        >
          <Input
            {...register('exchangeRate')}
            id="exchangeRate"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder={t('exchangeRatePlaceholder')}
            className="font-mono"
          />
        </Field>
        <Field
          label={t('commission')}
          htmlFor="commissionValue"
          error={errors.commissionValue?.message}
        >
          <div className="flex gap-1.5">
            <MyToggle
              label={t('commission')}
              items={commissionTypes}
              currentValue={commissionType}
              onChange={(v) => setValue('commissionType', v)}
            />
            <Input
              {...register('commissionValue')}
              id="commissionValue"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              className="font-mono"
            />
          </div>
        </Field>
      </div>
      <ExchangePreview {...preview} currency={toCurrency} />
      {errors.toAmount && <p className="text-xs text-destructive">{errors.toAmount.message}</p>}
      <Field label={t('date')} htmlFor="date">
        <Input {...register('date')} id="date" type="date" required />
      </Field>
      <SharingFields
        kind="exchange"
        amount={fromAmount}
        currency={fromCurrency}
        value={{ shared, split, settled }}
        onChange={(v) => {
          setValue('shared', v.shared);
          setValue('split', v.split);
          setValue('settled', v.settled);
        }}
      />
      <Button type="submit" size="xl" disabled={save.isPending || preview.receives.isZero()}>
        {save.isPending ? tCommon('saving') : t('saveButton')}
      </Button>
    </form>
  );
}
