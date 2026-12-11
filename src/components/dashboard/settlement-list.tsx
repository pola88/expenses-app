'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { useDeleteSettlement } from '@/actions/debts';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { useCurrentUser } from '@/components/current-user-provider';
import { formatDate } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import type { Settlement } from '@/types/debt';

/** Settlements of the month where the user paid or was paid. */
export function SettlementList({ settlements }: { settlements: Settlement[] }) {
  const t = useTranslations('debts');
  const tCommon = useTranslations('common');
  const me = useCurrentUser().id;
  const [deleting, setDeleting] = useState<string | null>(null);
  const remove = useDeleteSettlement(() => toast.success(t('deleted')));

  if (settlements.length === 0) return null;

  return (
    <div className="flex flex-col gap-1 border-t pt-3">
      <h3 className="text-xs font-semibold text-muted-foreground">{t('settlementsTitle')}</h3>
      <ul className="flex flex-col">
        {settlements.map((s) => {
          const paidByMe = s.fromUser.id === me;
          const other = (paidByMe ? s.toUser.name : s.fromUser.name) ?? t('someone');
          const linked = !!(s.expenseId || s.incomeId || s.exchangeId);
          return (
            <li key={s.id} className="flex min-h-10 items-center gap-3 text-sm">
              <span className="w-14 shrink-0 text-xs text-muted-foreground">
                {formatDate(s.date)}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {paidByMe ? t('youPaid', { name: other }) : t('theyPaid', { name: other })}
                {linked && (
                  <span className="ml-1 text-xs text-muted-foreground">· {t('linkedNote')}</span>
                )}
              </span>
              <span className={paidByMe ? 'font-mono text-expense' : 'font-mono text-income'}>
                {paidByMe ? '− ' : '+ '}
                {formatMoney(s.amount, s.currency)}
              </span>
              {!linked && (
                <button
                  type="button"
                  onClick={() => setDeleting(s.id)}
                  aria-label={tCommon('delete')}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t('deleteTitle')}
        description={t('deleteDescription')}
        confirmLabel={tCommon('delete')}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </div>
  );
}
