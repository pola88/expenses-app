import { apiFetch } from '@/lib/fetch';
import { categoryKeys, householdKey, movementKeys } from '@/lib/query-keys';
import type { Scope } from '@/lib/scope';
import { useQuery } from '@tanstack/react-query';
import type {
  Category,
  MovementExpense,
  MovementIncome,
  MovementExchange,
  RecurringTemplate,
  RecurringType,
} from '@/types/movement';

export const useGetExpenses = (from: string, to: string, scope: Scope) => {
  const { data: expenses = [], isLoading } = useQuery<MovementExpense[]>({
    queryKey: movementKeys.month('expense', scope, from),
    queryFn: () =>
      apiFetch<MovementExpense[]>(`/api/expenses?from=${from}&to=${to}&scope=${scope}`).then(
        (items) => items.map((e) => ({ ...e, type: 'expense' as const }))
      ),
  });

  return { expenses, isLoading };
};

export const useGetIncomes = (from: string, to: string, scope: Scope) => {
  const { data: incomes = [], isLoading } = useQuery<MovementIncome[]>({
    queryKey: movementKeys.month('income', scope, from),
    queryFn: () =>
      apiFetch<MovementIncome[]>(`/api/incomes?from=${from}&to=${to}&scope=${scope}`).then(
        (items) => items.map((i) => ({ ...i, type: 'income' as const }))
      ),
  });
  return { incomes, isLoading };
};

const fetchExchanges = (query: string) =>
  apiFetch<MovementExchange[]>(`/api/exchanges?${query}`).then((items) =>
    items.map((x) => ({ ...x, type: 'exchange' as const }))
  );

export const useGetExchanges = (from: string, to: string, scope: Scope) => {
  const { data: exchanges = [], isLoading } = useQuery<MovementExchange[]>({
    queryKey: movementKeys.month('exchange', scope, from),
    queryFn: () => fetchExchanges(`from=${from}&to=${to}&scope=${scope}`),
  });
  return { exchanges, isLoading };
};

export const useGetAllExchanges = (scope: Scope) => {
  const { data: exchanges = [], isLoading } = useQuery<MovementExchange[]>({
    queryKey: movementKeys.list('exchange', scope),
    queryFn: () => fetchExchanges(`scope=${scope}`),
  });
  return { exchanges, isLoading };
};

export const useGetRecurringTransactions = (type: RecurringType, scope: Scope) => {
  const { data: templates = [], isLoading } = useQuery<RecurringTemplate[]>({
    queryKey: movementKeys.templates(type, scope),
    queryFn: () =>
      apiFetch<RecurringTemplate[]>(`/api/${type}s?templates=true&scope=${scope}`).then((items) =>
        items.map((item) => ({ ...item, type }) as RecurringTemplate)
      ),
  });

  return { templates, isLoading };
};

export const useGetCategories = () => {
  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: categoryKeys.all,
    queryFn: () => apiFetch<Category[]>('/api/categories'),
  });
  return { categories, isLoading };
};

export type CategoryWithUsage = Category & { _count: { expenses: number } };

export const useGetCategoriesWithUsage = () => {
  const { data: categories = [], isLoading } = useQuery<CategoryWithUsage[]>({
    queryKey: categoryKeys.usage,
    queryFn: () => apiFetch<CategoryWithUsage[]>('/api/categories?usage=true'),
  });
  return { categories, isLoading };
};

type Member = { id: string; name: string | null; email: string | null };
type Household = { id: string; name: string; members: Member[] };

export const useGetHousehold = () => {
  const { data: household, isLoading } = useQuery<Household>({
    queryKey: householdKey,
    queryFn: () => apiFetch<Household>('/api/household'),
  });
  return { household, isLoading };
};
