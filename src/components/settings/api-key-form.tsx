'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useCreateApiKey } from '@/actions/settings';
import { createApiKeySchema, type CreateApiKeyInput } from '@/dtos/api-key.dto';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { CreatedApiKey } from '@/types/api-key';

export function ApiKeyForm({ onCreated }: { onCreated: (created: CreatedApiKey) => void }) {
  const t = useTranslations('settings.api');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateApiKeyInput>({ resolver: zodResolver(createApiKeySchema) });

  const create = useCreateApiKey((created) => {
    reset();
    onCreated(created);
  });

  return (
    <form
      onSubmit={handleSubmit((data) => create.mutate(data))}
      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start md:py-5"
    >
      <Field
        label={t('name')}
        htmlFor="api-key-name"
        error={errors.name?.message && t(`errors.${errors.name.message}`)}
        className="flex-1"
      >
        <Input
          id="api-key-name"
          placeholder={t('namePlaceholder')}
          autoComplete="off"
          aria-invalid={!!errors.name}
          {...register('name')}
        />
      </Field>
      <Button type="submit" size="md" className="h-10 sm:mt-[25px]" disabled={create.isPending}>
        {create.isPending ? t('generating') : t('generate')}
      </Button>
    </form>
  );
}
