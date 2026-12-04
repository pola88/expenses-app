'use client';

import { useForm, type FieldError } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useChangePassword } from '@/actions/account';
import { changePasswordSchema, type ChangePasswordInput } from '@/dtos/auth.dto';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';

const FIELDS = [
  { name: 'currentPassword', autoComplete: 'current-password' },
  { name: 'newPassword', autoComplete: 'new-password' },
  { name: 'confirmPassword', autoComplete: 'new-password' },
] as const;

export function ChangePasswordForm() {
  const t = useTranslations('settings.password');
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema) });

  const change = useChangePassword({
    onSuccess: () => {
      reset();
      toast.success(t('saved'));
    },
    onWrongPassword: () => setError('currentPassword', { message: 'wrong' }, { shouldFocus: true }),
  });

  const errorText = (error?: FieldError) => error?.message && t(`errors.${error.message}`);

  return (
    <form
      onSubmit={handleSubmit((data) => change.mutate(data))}
      className="flex flex-col gap-4 py-4 md:py-5"
    >
      {FIELDS.map(({ name, autoComplete }) => (
        <Field key={name} label={t(name)} htmlFor={name} error={errorText(errors[name])}>
          <PasswordInput
            id={name}
            autoComplete={autoComplete}
            aria-invalid={!!errors[name]}
            {...register(name)}
          />
        </Field>
      ))}
      <Button type="submit" size="md" className="self-start" disabled={change.isPending}>
        {change.isPending ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
