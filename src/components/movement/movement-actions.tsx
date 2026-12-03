'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ResponsiveModal } from '@/components/ui/responsive-modal';
import { ExpenseForm } from '@/components/quick-add/expense-form';
import { IncomeForm } from '@/components/quick-add/income-form';
import type { Movement } from '@/types/movement';
import { useDeleteMovement } from '@/actions/movements';
import { toDateInput } from '@/lib/date';

type Props = { movement: Movement };

function EditContent({ movement, onSuccess }: { movement: Movement; onSuccess: () => void }) {
  if (movement.type === 'expense') {
    return (
      <ExpenseForm
        editId={movement.id}
        initialValues={{
          amount: movement.amount,
          currency: movement.currency,
          description: movement.description,
          date: toDateInput(movement.date),
          categoryId: movement.category.id,
          isRecurring: movement.isRecurring,
        }}
        onSuccess={onSuccess}
      />
    );
  }
  if (movement.type === 'income') {
    return (
      <IncomeForm
        editId={movement.id}
        initialValues={{
          amount: movement.amount,
          currency: movement.currency,
          description: movement.description,
          date: toDateInput(movement.date),
          isRecurring: movement.isRecurring,
        }}
        onSuccess={onSuccess}
      />
    );
  }
  return null;
}

export function MovementActions({ movement }: Props) {
  const t = useTranslations('dashboard.movement');
  const tCommon = useTranslations('common');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deleteMutation = useDeleteMovement(() => toast.success(t('deleted')));

  const handleEditSuccess = () => {
    setEditOpen(false);
    toast.success(t('updated'));
  };

  const editTitle = movement.type === 'expense' ? t('editExpense') : t('editIncome');
  const canEdit = movement.type !== 'exchange';

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex h-11 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-opacity hover:bg-muted hover:text-foreground focus:opacity-100 md:h-7 md:w-7 md:opacity-0 md:group-hover:opacity-100"
            aria-label={tCommon('actions')}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {canEdit && (
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil className="mr-2 h-4 w-4" />
              {tCommon('edit')}
            </DropdownMenuItem>
          )}
          {canEdit && <DropdownMenuSeparator />}
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            {tCommon('delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {canEdit && (
        <ResponsiveModal open={editOpen} onOpenChange={setEditOpen} title={editTitle}>
          <EditContent movement={movement} onSuccess={handleEditSuccess} />
        </ResponsiveModal>
      )}

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteConfirmDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
              onClick={() => deleteMutation.mutate(movement)}
            >
              {tCommon('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
