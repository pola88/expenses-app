import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ChangePasswordInput } from '@/dtos/auth.dto';
import { ApiError, apiSend } from '@/lib/fetch';

export const useChangePassword = (handlers: {
  onSuccess: () => void;
  onWrongPassword: () => void;
}) =>
  useMutation({
    mutationFn: (data: ChangePasswordInput) => apiSend('/api/account/password', 'PATCH', data),
    onSuccess: handlers.onSuccess,
    onError: (err: Error) => {
      // Body is validated on the client, so a 400 here means a wrong current password
      if (err instanceof ApiError && err.status === 400) handlers.onWrongPassword();
      else toast.error(err.message);
    },
  });
