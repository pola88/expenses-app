import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/fetch';
import { movementKeys, walletKeys } from '@/lib/query-keys';
import type { MovementType, RecurringTemplate } from '@/types/movement';

const onError = (err: Error) => toast.error(err.message);

const send = (url: string, method: 'POST' | 'PATCH', data: object) =>
  apiFetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

/** Refresca la wallet y todas las listas de movimientos. */
export const useInvalidateMovements = () => {
  const qc = useQueryClient();
  return () => {
    const types: MovementType[] = ['expense', 'income', 'exchange'];
    qc.invalidateQueries({ queryKey: walletKeys.all });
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
      editId ? send(`/api/${type}s/${editId}`, 'PATCH', data) : send(`/api/${type}s`, 'POST', data),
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
      send(`/api/${type}s/${id}`, 'PATCH', { recurringActive: !recurringActive }),
    onSuccess: (_, template) => {
      invalidate();
      onSuccess(!template.recurringActive);
    },
    onError,
  });
};
