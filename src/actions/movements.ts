import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch, apiSend } from '@/lib/fetch';
import { debtKeys, invoiceKeys, movementKeys, statsKeys, walletKeys } from '@/lib/query-keys';
import type { MovementType, RecurringTemplate } from '@/types/movement';

const onError = (err: Error) => toast.error(err.message);

/** Refreshes the wallet, charts, debts, invoices and all movement lists. */
export const useInvalidateMovements = () => {
  const qc = useQueryClient();
  return () => {
    const types: MovementType[] = ['expense', 'income', 'exchange'];
    qc.invalidateQueries({ queryKey: walletKeys.all });
    qc.invalidateQueries({ queryKey: statsKeys.all });
    // A shared movement changes the debts between members
    qc.invalidateQueries({ queryKey: debtKeys.all });
    // An income can be linked to an invoice payment
    qc.invalidateQueries({ queryKey: invoiceKeys.all });
    types.forEach((type) => qc.invalidateQueries({ queryKey: movementKeys.all(type) }));
  };
};

/** Creates a movement, or edits it when given `editId`. */
export const useSaveMovement = <T extends object>(
  type: MovementType,
  { editId, onSuccess }: { editId?: string; onSuccess: () => void }
) => {
  const invalidate = useInvalidateMovements();
  return useMutation({
    mutationFn: (data: T) =>
      editId
        ? apiSend(`/api/${type}s/${editId}`, 'PATCH', data)
        : apiSend(`/api/${type}s`, 'POST', data),
    onSuccess: () => {
      invalidate();
      onSuccess();
    },
    onError,
  });
};

export const useDeleteMovement = (onSuccess: () => void) => {
  const invalidate = useInvalidateMovements();
  return useMutation({
    mutationFn: ({ type, id }: { type: MovementType; id: string }) =>
      apiFetch(`/api/${type}s/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidate();
      onSuccess();
    },
    onError,
  });
};

/** Pauses an active recurring item or resumes a paused one. */
export const useToggleRecurring = (onSuccess: (active: boolean) => void) => {
  const invalidate = useInvalidateMovements();
  return useMutation({
    mutationFn: ({ type, id, recurringActive }: RecurringTemplate) =>
      apiSend(`/api/${type}s/${id}`, 'PATCH', { recurringActive: !recurringActive }),
    onSuccess: (_, template) => {
      invalidate();
      onSuccess(!template.recurringActive);
    },
    onError,
  });
};
