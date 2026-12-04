'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { loginSchema, LoginInput } from '@/dtos/auth.dto';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { AuthCard, AuthError } from '@/components/auth/auth-card';

export default function LoginPage() {
  const t = useTranslations('auth.login');
  const router = useRouter();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginInput) => {
    setAuthError(null);
    const result = await signIn('credentials', { ...data, redirect: false });
    if (result?.error) {
      setAuthError(t('invalidCredentials'));
      return;
    }
    router.push('/');
    router.refresh();
  };

  return (
    <AuthCard
      title={t('title')}
      subtitle={t('subtitle')}
      footer={{ text: t('noAccount'), link: t('register'), href: '/register' }}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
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
            autoComplete="current-password"
            {...register('password')}
          />
        </Field>
        <AuthError message={authError} />
        <Button type="submit" size="xl" disabled={isSubmitting}>
          {isSubmitting ? t('submitting') : t('submit')}
        </Button>
      </form>
    </AuthCard>
  );
}
