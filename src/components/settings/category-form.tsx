'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
import type { CategoryInput } from '@/actions/settings';
import { CategoryIcon } from '@/components/category-icon';
import { Button } from '@/components/ui/button';
import { EmojiPicker, EmojiPickerSearch, EmojiPickerContent } from '@/components/ui/emoji-picker';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const COLORS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#84cc16',
  '#10b981',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#6b7280',
  '#059669',
  '#dc2626',
];

export function CategoryForm({
  defaultValues,
  onSubmit,
  isPending,
}: {
  defaultValues?: Partial<CategoryInput>;
  onSubmit: (data: CategoryInput) => void;
  isPending: boolean;
}) {
  const t = useTranslations('settings.categories');
  const [pickerOpen, setPickerOpen] = useState(false);

  const schema = z.object({
    name: z.string().min(1, t('nameRequired')).max(50),
    icon: z.string().min(1),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryInput>({
    resolver: zodResolver(schema),
    defaultValues: { icon: '🛒', color: '#3b82f6', name: '', ...defaultValues },
  });

  const icon = watch('icon');
  const color = watch('color');
  const name = watch('name');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <Field label={t('name')} htmlFor="name" error={errors.name?.message}>
        <Input {...register('name')} id="name" placeholder={t('namePlaceholder')} autoFocus />
      </Field>

      <Field label={t('icon')}>
        <Popover open={pickerOpen} onOpenChange={setPickerOpen} modal={true}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex h-11 w-full items-center gap-2 rounded-[9px] border border-input bg-background px-3 text-sm transition-colors hover:bg-muted/50"
            >
              <span className="text-xl">{icon}</span>
              <span className="text-muted-foreground">{t('changeIcon')}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <EmojiPicker
              className="h-105 overflow-visible"
              onEmojiSelect={({ emoji }) => {
                setValue('icon', emoji);
                setPickerOpen(false);
              }}
            >
              <EmojiPickerSearch />
              <EmojiPickerContent />
            </EmojiPicker>
          </PopoverContent>
        </Popover>
      </Field>

      <Field label={t('color')}>
        <div className="flex flex-wrap gap-2.5">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={c}
              aria-pressed={color === c}
              onClick={() => setValue('color', c)}
              className={`h-7 w-7 rounded-full transition-transform ${
                color === c
                  ? 'scale-125 ring-2 ring-foreground/30 ring-offset-2'
                  : 'hover:scale-110'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </Field>

      <div className="flex items-center gap-3 rounded-xl bg-sidebar px-4 py-3">
        <CategoryIcon icon={icon} color={color} />
        <span className={name ? 'text-sm font-medium' : 'text-sm text-muted-foreground'}>
          {name || t('preview')}
        </span>
      </div>

      <Button type="submit" size="xl" disabled={isPending}>
        {isPending ? t('saving') : t('save')}
      </Button>
    </form>
  );
}
