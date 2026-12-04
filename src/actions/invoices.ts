import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useInvalidateMovements } from '@/actions/movements';
import { todayInput } from '@/lib/date';
import { apiFetch, apiSend } from '@/lib/fetch';
import { clientsKey, invoiceItemsKey, invoiceKeys, issuerKey } from '@/lib/query-keys';
import type { Client, Invoice, InvoiceItem, LinkableIncome, Party } from '@/types/invoice';

const onError = (err: Error) => toast.error(err.message);

export const useInvoices = () => {
  const { data: invoices = [], isLoading } = useQuery({
    queryKey: invoiceKeys.list,
    queryFn: () => apiFetch<Invoice[]>('/api/invoices'),
  });
  return { invoices, isLoading };
};

export const useInvoiceTemplates = () => {
  const { data: templates = [], isLoading } = useQuery({
    queryKey: invoiceKeys.templates,
    queryFn: () => apiFetch<Invoice[]>('/api/invoices?templates=true'),
  });
  return { templates, isLoading };
};

export const useInvoice = (id: string) => {
  const { data: invoice, isLoading } = useQuery({
    queryKey: invoiceKeys.detail(id),
    queryFn: () => apiFetch<Invoice>(`/api/invoices/${id}`),
  });
  return { invoice, isLoading };
};

/** Number that would be assigned for that date. */
export const useNextNumber = (date: string, invoiceId: string | undefined, enabled: boolean) => {
  const { data } = useQuery({
    queryKey: invoiceKeys.nextNumber(date, invoiceId),
    queryFn: () => {
      const params = new URLSearchParams({ date, ...(invoiceId && { invoiceId }) });
      return apiFetch<{ number: string }>(`/api/invoices/next-number?${params}`);
    },
    enabled: enabled && !!date,
  });
  return data?.number;
};

export const useLinkableIncomes = (id: string, enabled: boolean) => {
  const { data: incomes = [], isLoading } = useQuery({
    queryKey: invoiceKeys.linkableIncomes(id),
    queryFn: () => apiFetch<LinkableIncome[]>(`/api/invoices/${id}/linkable-incomes`),
    enabled,
  });
  return { incomes, isLoading };
};

export const useIssuer = () => {
  const { data: issuer, isLoading } = useQuery({
    queryKey: issuerKey,
    queryFn: () => apiFetch<Party | null>('/api/issuer'),
  });
  return { issuer, isLoading };
};

export const useSaveIssuer = (onSuccess: () => void) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: object) => apiSend('/api/issuer', 'PUT', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: issuerKey });
      qc.invalidateQueries({ queryKey: invoiceKeys.all });
      onSuccess();
    },
    onError,
  });
};

/** List with create, edit and archive. Used by clients and items. */
const useCatalog = <T>(url: string, queryKey: readonly string[]) => {
  const qc = useQueryClient();
  const { data: items = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => apiFetch<T[]>(url),
  });
  const onSuccess = () => {
    qc.invalidateQueries({ queryKey });
    qc.invalidateQueries({ queryKey: invoiceKeys.all });
  };
  const save = useMutation({
    mutationFn: ({ id, data }: { id?: string; data: object }) =>
      id ? apiSend(`${url}/${id}`, 'PATCH', data) : apiSend(url, 'POST', data),
    onSuccess,
    onError,
  });
  const archive = useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      apiSend(`${url}/${id}`, 'PATCH', { archived }),
    onSuccess,
    onError,
  });
  return { items, isLoading, save, archive };
};

export const useClients = () => useCatalog<Client>('/api/clients', clientsKey);
export const useInvoiceItems = () => useCatalog<InvoiceItem>('/api/invoice-items', invoiceItemsKey);

/** Creates the invoice, or edits it when given `id`. */
export const useSaveInvoice = (id: string | undefined, onSuccess: (invoice: Invoice) => void) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: object) =>
      id
        ? apiSend<Invoice>(`/api/invoices/${id}`, 'PATCH', data)
        : apiSend<Invoice>('/api/invoices', 'POST', data),
    onSuccess: (invoice) => {
      qc.invalidateQueries({ queryKey: invoiceKeys.all });
      onSuccess(invoice);
    },
    onError,
  });
};

type CreatedInvoice = { invoice: Invoice; issueError?: string };

/** Creates and issues. If issuing fails, returns the created draft and the error. */
export const useCreateAndIssue = (onSuccess: (result: CreatedInvoice) => void) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: object): Promise<CreatedInvoice> => {
      const invoice = await apiSend<Invoice>('/api/invoices', 'POST', data);
      try {
        return { invoice: await apiSend<Invoice>(`/api/invoices/${invoice.id}/issue`, 'POST') };
      } catch (e) {
        return { invoice, issueError: e instanceof Error ? e.message : String(e) };
      }
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: invoiceKeys.all });
      onSuccess(result);
    },
    onError,
  });
};

export type InvoiceAction = 'issue' | 'cancel' | 'duplicate' | 'delete' | 'pause' | 'resume';

const runAction = (id: string, action: InvoiceAction): Promise<Invoice | null> => {
  const url = `/api/invoices/${id}`;
  if (action === 'delete') {
    return apiFetch(url, { method: 'DELETE' }).then(() => null);
  }
  if (action === 'pause' || action === 'resume') {
    return apiSend<Invoice>(`${url}/recurring`, 'PATCH', { active: action === 'resume' });
  }
  const body = action === 'duplicate' ? { date: todayInput() } : {};
  return apiSend<Invoice>(`${url}/${action}`, 'POST', body);
};

export const useInvoiceAction = (
  id: string,
  onSuccess: (action: InvoiceAction, invoice: Invoice | null) => void
) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (action: InvoiceAction) => runAction(id, action),
    onSuccess: (invoice, action) => {
      // After deleting, refetching the detail would 404
      if (action === 'delete') {
        qc.invalidateQueries({ queryKey: invoiceKeys.list });
        qc.invalidateQueries({ queryKey: invoiceKeys.nextNumbers });
        qc.invalidateQueries({ queryKey: invoiceKeys.templates });
      } else {
        qc.invalidateQueries({ queryKey: invoiceKeys.all });
      }
      onSuccess(action, invoice);
    },
    onError,
  });
};

export const useAddPayment = (id: string, onSuccess: () => void) => {
  const invalidate = useInvalidateMovements();
  return useMutation({
    mutationFn: (data: object) => apiSend(`/api/invoices/${id}/payments`, 'POST', data),
    onSuccess: () => {
      invalidate();
      onSuccess();
    },
    onError,
  });
};

export const useDeletePayment = (id: string, onSuccess: () => void) => {
  const invalidate = useInvalidateMovements();
  return useMutation({
    mutationFn: ({ paymentId, deleteIncome }: { paymentId: string; deleteIncome: boolean }) =>
      apiFetch(`/api/invoices/${id}/payments/${paymentId}?deleteIncome=${deleteIncome}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      invalidate();
      onSuccess();
    },
    onError,
  });
};
