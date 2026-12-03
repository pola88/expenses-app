import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/fetch';
import { categoryKeys, telegramLinkKey } from '@/lib/query-keys';
import type { Category } from '@/types/movement';

export type CategoryInput = Omit<Category, 'id'>;

export const useSaveCategory = (onSuccess: (edited: boolean) => void) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: CategoryInput }) =>
      apiFetch(id ? `/api/categories/${id}` : '/api/categories', {
        method: id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: categoryKeys.all });
      onSuccess(!!id);
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useDeleteCategory = (handlers: { onSuccess: () => void; onSettled: () => void }) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: categoryKeys.all });
      handlers.onSuccess();
    },
    onError: (err: Error) => toast.error(err.message),
    onSettled: handlers.onSettled,
  });
};

type LinkCode = { code: string; deepLink: string | null; expiresInMinutes: number };

export const useTelegramLink = () => {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ linked: boolean }>({
    queryKey: telegramLinkKey,
    queryFn: () => apiFetch<{ linked: boolean }>('/api/telegram/link'),
  });
  const generate = useMutation({
    mutationFn: () => apiFetch<LinkCode>('/api/telegram/link', { method: 'POST' }),
    onError: (err: Error) => toast.error(err.message),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: telegramLinkKey });

  return { linked: data?.linked ?? false, isLoading, generate, refresh };
};
