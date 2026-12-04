'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { registerSchema, RegisterInput } from '@/dtos/auth.dto';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MyToggle } from '@/components/toggle';
import { Field } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { AuthCard, AuthError } from '@/components/auth/auth-card';

type HouseholdMode = 'create' | 'join';

export default function RegisterPage() {
  const t = useTranslations('auth.register');
  const router = useRouter();
  const [mode, setMode] = useState<HouseholdMode>('create');
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    // The hidden household field must not validate or block submission
    shouldUnregister: true,
  });

  const modes: { value: HouseholdMode; label: string }[] = [
    { value: 'create', label: t('createNew') },
    { value: 'join', label: t('joinExisting') },
  ];

  const onSubmit = async (data: RegisterInput) => {
    setServerError(null);

    const payload: RegisterInput = {
      name: data.name,
      email: data.email,
      password: data.password,
      ...(mode === 'create' && data.householdName ? { householdName: data.householdName } : {}),
      ...(mode === 'join' && data.householdId ? { householdId: data.householdId } : {}),
    };

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = await res.json();
      setServerError(body.error ?? 'Error');
      return;
    }

    const result = await signIn('credentials', {
      email: data.email,
      password: data.password,
      redirect: false,
    });

    if (result?.error) {
      setServerError(t('sessionError'));
      router.push('/login');
      return;
    }

    router.push('/');
    router.refresh();
  };

  return (
    <AuthCard
      title={t('title')}
      subtitle={t('subtitle')}
      footer={{ text: t('hasAccount'), link: t('login'), href: '/login' }}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Field label={t('name')} htmlFor="name" error={errors.name?.message}>
          <Input
            id="name"
            placeholder={t('namePlaceholder')}
            autoComplete="name"
            {...register('name')}
          />
        </Field>
        <Field label={t('email')} htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            placeholder={t('emailPlaceholder')}
            autoComplete="email"
            {...register('email')}
          />
        </Field>
        <Field label={t('password')} htmlFor="password" error={errors.password?.message}>
          <PasswordInput
            id="password"
            placeholder={t('passwordPlaceholder')}
            autoComplete="new-password"
            {...register('password')}
          />
        </Field>
        <Field
          label={t('household')}
          htmlFor="household"
          error={(mode === 'create' ? errors.householdName : errors.householdId)?.message}
        >
          <MyToggle
            label={t('household')}
            items={modes}
            currentValue={mode}
            onChange={setMode}
            fullWidth
          />
          {mode === 'create' ? (
            <Input
              key="create"
              id="household"
              placeholder={t('householdNamePlaceholder')}
              {...register('householdName')}
            />
          ) : (
            <Input
              key="join"
              id="household"
              placeholder={t('householdIdPlaceholder')}
              {...register('householdId')}
            />
          )}
          <p className="text-xs text-muted-foreground">
            {mode === 'create' ? t('createHelp') : t('joinHelp')}
          </p>
        </Field>
        <AuthError message={serverError} />
        <Button type="submit" size="xl" disabled={isSubmitting}>
          {isSubmitting ? t('submitting') : t('submit')}
        </Button>
      </form>
    </AuthCard>
  );
}
