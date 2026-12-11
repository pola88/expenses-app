import type { MovementType, RecurringType } from '@/types/movement';
import type { Scope } from '@/lib/scope';

/**
 * Wallet query keys. All hang from `wallet.all`, so an
 * `invalidateQueries({ queryKey: walletKeys.all })` refreshes balance and monthly summary.
 */
export const walletKeys = {
  all: ['wallet'] as const,
  balance: (scope: Scope) => [...walletKeys.all, 'balance', scope] as const,
  month: (scope: Scope, month: string | undefined) =>
    [...walletKeys.all, 'month', scope, month ?? 'current'] as const,
};

/** Movement keys. Invalidating `all(type)` also refreshes their templates. */
export const movementKeys = {
  all: (type: MovementType) => [`${type}s`] as const,
  month: (type: MovementType, scope: Scope, from: string) =>
    [...movementKeys.all(type), scope, from] as const,
  list: (type: MovementType, scope: Scope) => [...movementKeys.all(type), scope] as const,
  templates: (type: RecurringType, scope: Scope) =>
    [...movementKeys.all(type), 'templates', scope] as const,
};

/** Dashboard charts. Invalidating `statsKeys.all` refreshes both. */
export const statsKeys = {
  all: ['stats'] as const,
  categories: (scope: Scope, month: string | undefined) =>
    [...statsKeys.all, 'categories', scope, month ?? 'current'] as const,
  monthly: (scope: Scope) => [...statsKeys.all, 'monthly', scope] as const,
};

/** Debts between members and the settlements that pay them. They change together. */
export const debtKeys = {
  all: ['debts'] as const,
  settlements: (from: string) => [...debtKeys.all, 'settlements', from] as const,
};

/** Invalidating `categoryKeys.all` also refreshes the usage count. */
export const categoryKeys = {
  all: ['categories'] as const,
  usage: ['categories', 'usage'] as const,
};

/** Invalidating `invoiceKeys.all` refreshes lists, detail and monthly templates. */
export const invoiceKeys = {
  all: ['invoices'] as const,
  list: ['invoices', 'list'] as const,
  templates: ['invoices', 'templates'] as const,
  detail: (id: string) => ['invoices', 'detail', id] as const,
  nextNumbers: ['invoices', 'next-number'] as const,
  nextNumber: (date: string, id?: string) => [...invoiceKeys.nextNumbers, date, id] as const,
  linkableIncomes: (id: string) => ['invoices', 'detail', id, 'incomes'] as const,
};
export const clientsKey = ['clients'] as const;
export const invoiceItemsKey = ['invoice-items'] as const;
export const issuerKey = ['issuer'] as const;

export const householdKey = ['household'] as const;
export const telegramLinkKey = ['telegram-link'] as const;
export const apiKeysKey = ['api-keys'] as const;
