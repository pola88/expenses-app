'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { MyToggle } from '@/components/toggle';
import { ResponsiveModal } from '@/components/ui/responsive-modal';
import type { MovementType } from '@/types/movement';
import { ExpenseForm } from './expense-form';
import { IncomeForm } from './income-form';
import { ExchangeForm } from './exchange-form';
import { useQuickAdd } from './quick-add-provider';
import { useScope } from '@/lib/hooks/useScope';

function QuickAddTabs({ onSuccess }: { onSuccess: (label: string) => void }) {
  const t = useTranslations('quickAdd');
  const { options } = useQuickAdd();
  const [type, setType] = useState<MovementType>(options.type);
  // From the household view, new movements start as shared
  const defaultShared = useScope().scope === 'household';

  const tabs: { value: MovementType; label: string }[] = [
    { value: 'expense', label: t('expenseTab') },
    { value: 'income', label: t('incomeTab') },
    { value: 'exchange', label: t('exchangeTab') },
  ];

  return (
    <div className="flex flex-col gap-4">
      <MyToggle label={t('title')} items={tabs} currentValue={type} onChange={setType} fullWidth />
      {type === 'expense' && (
        <ExpenseForm
          defaultRecurring={options.recurring}
          defaultShared={defaultShared}
          onSuccess={() => onSuccess(t('expenseSaved'))}
        />
      )}
      {type === 'income' && (
        <IncomeForm
          defaultRecurring={options.recurring}
          defaultShared={defaultShared}
          onSuccess={() => onSuccess(t('incomeSaved'))}
        />
      )}
      {type === 'exchange' && (
        <ExchangeForm
          defaultShared={defaultShared}
          onSuccess={() => onSuccess(t('exchangeSaved'))}
        />
      )}
    </div>
  );
}

export function QuickAddSheet() {
  const { open, closeQuickAdd } = useQuickAdd();
  const t = useTranslations('quickAdd');
  const router = useRouter();

  const handleSuccess = (label: string) => {
    closeQuickAdd();
    toast.success(label);
    router.refresh();
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(v) => !v && closeQuickAdd()}
      title={t('title')}
      hideTitleOnMobile
    >
      <QuickAddTabs onSuccess={handleSuccess} />
    </ResponsiveModal>
  );
}
