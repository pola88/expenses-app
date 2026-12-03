'use client';

import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { useQuickAdd } from '../quick-add/quick-add-provider';
import { Button } from '../ui/button';
import type { MovementType } from '@/types/movement';

type AddButtonProps = { label?: string; type?: MovementType };

export const AddButton = ({ label, type }: AddButtonProps) => {
  const { openQuickAdd } = useQuickAdd();
  const t = useTranslations('dashboard');

  return (
    <Button size="md" onClick={() => openQuickAdd({ type })} className="hidden md:flex">
      <Plus /> {label ?? t('add')}
    </Button>
  );
};
