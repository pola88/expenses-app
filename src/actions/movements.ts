import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch, apiSend } from '@/lib/fetch';
import { invoiceKeys, movementKeys, walletKeys } from '@/lib/query-keys';
import type { MovementType, RecurringTemplate } from '@/types/movement';

const onError = (err: Error) => toast.error(err.message);

/** Refresca la wallet, las facturas y todas las listas de movimientos. */
export const useInvalidateMovements = () => {
  const qc = useQueryClient();
  return () => {
    const types: MovementType[] = ['expense', 'income', 'exchange'];
    qc.invalidateQueries({ queryKey: walletKeys.all });
    // Un ingreso puede estar unido al pago de una factura
    qc.invalidateQueries({ queryKey: invoiceKeys.all });
    types.forEach((type) => qc.invalidateQueries({ queryKey: movementKeys.all(type) }));
  };
};

/** Crea un movimiento, o lo edita si recibe `editId`. */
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

/** Pausa un recurrente activo o reanuda uno pausado. */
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
