import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch, apiSend } from '@/lib/fetch';
import { apiKeysKey, categoryKeys, telegramLinkKey } from '@/lib/query-keys';
import type { CreateApiKeyInput } from '@/dtos/api-key.dto';
import type { ApiKey, CreatedApiKey } from '@/types/api-key';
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

export const useApiKeys = () => {
  const { data, isLoading, isError } = useQuery({
    queryKey: apiKeysKey,
    queryFn: () => apiFetch<ApiKey[]>('/api/api-keys'),
  });
  return { apiKeys: data ?? [], isLoading, isError };
};

export const useCreateApiKey = (onSuccess: (created: CreatedApiKey) => void) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateApiKeyInput) => apiSend<CreatedApiKey>('/api/api-keys', 'POST', data),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: apiKeysKey });
      onSuccess(created);
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useRevokeApiKey = (handlers: { onSuccess: () => void; onSettled: () => void }) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/api-keys/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: apiKeysKey });
      handlers.onSuccess();
    },
    onError: (err: Error) => toast.error(err.message),
    onSettled: handlers.onSettled,
  });
};
