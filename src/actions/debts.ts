import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch, apiSend } from '@/lib/fetch';
import { debtKeys, walletKeys } from '@/lib/query-keys';
import type { Debt, Settlement } from '@/types/debt';
import type { CreateSettlementInput } from '@/dtos/settlement.dto';

export const useGetDebts = () => {
  const { data: debts = [], isLoading } = useQuery<Debt[]>({
    queryKey: debtKeys.all,
    queryFn: () => apiFetch<Debt[]>('/api/debts'),
  });
  return { debts, isLoading };
};

export const useGetSettlements = (from: string, to: string) => {
  const { data: settlements = [], isLoading } = useQuery<Settlement[]>({
    queryKey: debtKeys.settlements(from),
    queryFn: () => apiFetch<Settlement[]>(`/api/settlements?from=${from}&to=${to}`),
  });
  return { settlements, isLoading };
};

/** A settlement moves both balances and the debt between them. */
const useInvalidateDebts = () => {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: debtKeys.all });
    qc.invalidateQueries({ queryKey: walletKeys.all });
  };
};

type SettlementPayload = Omit<CreateSettlementInput, 'date'> & { date: string };

export const useCreateSettlement = (onSuccess: () => void) => {
  const invalidate = useInvalidateDebts();
  return useMutation({
    mutationFn: (data: SettlementPayload) => apiSend('/api/settlements', 'POST', data),
    onSuccess: () => {
      invalidate();
      onSuccess();
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useDeleteSettlement = (onSuccess: () => void) => {
  const invalidate = useInvalidateDebts();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/settlements/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidate();
      onSuccess();
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
