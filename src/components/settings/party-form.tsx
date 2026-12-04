'use client';

import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { clientSchema, issuerSchema } from '@/dtos/invoice.dto';
import type { Party } from '@/types/invoice';

type Values = z.input<typeof clientSchema>;

type PartyFormProps = {
  defaultValues?: Party;
  /** The issuer needs an email; the client doesn't. */
  emailRequired?: boolean;
  onSubmit: (data: Values) => void;
  isPending: boolean;
};

const FIELDS = ['name', 'address', 'city', 'state', 'postalCode', 'country', 'taxId'] as const;
const OPTIONAL = ['state', 'postalCode', 'taxId'];

export function PartyForm({ defaultValues, emailRequired, onSubmit, isPending }: PartyFormProps) {
  const t = useTranslations('settings.party');
  const tCommon = useTranslations('common');
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(emailRequired ? issuerSchema : clientSchema),
    defaultValues,
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'customFields' });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {FIELDS.map((name) => (
        <Field
          key={name}
          label={t(name)}
          htmlFor={name}
          note={OPTIONAL.includes(name) ? tCommon('optional') : undefined}
          error={errors[name] && t('invalid')}
        >
          <Input {...register(name)} id={name} aria-invalid={!!errors[name]} />
        </Field>
      ))}
      <Field
        label={t('email')}
        htmlFor="email"
        note={emailRequired ? undefined : tCommon('optional')}
        error={errors.email && t('invalidEmail')}
      >
        <Input {...register('email')} id="email" type="email" aria-invalid={!!errors.email} />
      </Field>
      <div className="flex flex-col gap-3">
        {fields.map((field, i) => {
          const name = `customFields.${i}` as const;
          const error = errors.customFields?.[i];
          return (
            <div key={field.id} className="flex items-end gap-2">
              <Field label={t('customLabel')} htmlFor={`${name}.label`} className="flex-1">
                <Input
                  {...register(`${name}.label`)}
                  id={`${name}.label`}
                  placeholder={t('customLabelPlaceholder')}
                  aria-invalid={!!error?.label}
                />
              </Field>
              <Field label={t('customValue')} htmlFor={`${name}.value`} className="flex-1">
                <Input
                  {...register(`${name}.value`)}
                  id={`${name}.value`}
                  aria-invalid={!!error?.value}
                />
              </Field>
              <Button
                type="button"
                variant="ghost"
                className="size-11 md:size-10"
                aria-label={t('removeCustom')}
                onClick={() => remove(i)}
              >
                <Trash2 />
              </Button>
            </div>
          );
        })}
        {errors.customFields && <p className="text-xs text-destructive">{t('invalidCustom')}</p>}
        {fields.length < 10 && (
          <Button
            type="button"
            variant="outline"
            className="h-11 md:h-10"
            onClick={() => append({ label: '', value: '' })}
          >
            <Plus /> {t('addCustom')}
          </Button>
        )}
      </div>
      <Button type="submit" size="xl" disabled={isPending}>
        {isPending ? tCommon('saving') : tCommon('save')}
      </Button>
    </form>
  );
}
