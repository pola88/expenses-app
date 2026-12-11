'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useCreateSettlement } from '@/actions/debts';
import { useCurrentUser } from '@/components/current-user-provider';
import { AmountField } from '@/components/quick-add/amount-field';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ResponsiveModal } from '@/components/ui/responsive-modal';
import { createSettlementSchema, type CreateSettlementInput } from '@/dtos/settlement.dto';
import { todayInput } from '@/lib/date';
import type { DebtLine } from '@/lib/hooks/useDebtLines';

type SettleValues = Omit<CreateSettlementInput, 'date'> & { date: string };

type Props = { line: DebtLine | null; onClose: () => void };

export function SettleDialog({ line, onClose }: Props) {
  const t = useTranslations('debts');
  const name = line?.name ?? t('someone');
  const title = line?.owesMe ? t('theyPaidTitle', { name }) : t('youPaidTitle', { name });

  return (
    <ResponsiveModal open={!!line} onOpenChange={(open) => !open && onClose()} title={title}>
      {line && <SettleForm line={line} onSuccess={onClose} />}
    </ResponsiveModal>
  );
}

function SettleForm({ line, onSuccess }: { line: DebtLine; onSuccess: () => void }) {
  const t = useTranslations('debts');
  const tCommon = useTranslations('common');
  const me = useCurrentUser().id;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SettleValues>({
    resolver: zodResolver(createSettlementSchema),
    defaultValues: {
      // Who owes pays: they pay me, or I pay them
      fromUserId: line.owesMe ? line.userId : me,
      toUserId: line.owesMe ? me : line.userId,
      amount: line.amount,
      currency: line.currency,
      date: todayInput(),
    },
  });
  const create = useCreateSettlement(() => {
    toast.success(t('saved'));
    onSuccess();
  });

  return (
    <form onSubmit={handleSubmit((d) => create.mutate(d))} className="flex flex-col gap-4">
      <AmountField
        label={t('amount')}
        registration={register('amount')}
        error={errors.amount?.message}
        currency={line.currency}
      />
      <p className="-mt-2 text-xs text-muted-foreground">{t('partialNote')}</p>
      <Field label={t('date')} htmlFor="date">
        <Input {...register('date')} id="date" type="date" required />
      </Field>
      <Button type="submit" size="xl" disabled={create.isPending}>
        {create.isPending ? tCommon('saving') : t('save')}
      </Button>
    </form>
  );
}
