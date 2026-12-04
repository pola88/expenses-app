import type { MovementType, RecurringType } from '@/types/movement';

/**
 * Query keys de la wallet. Todas cuelgan de `wallet.all`, así un
 * `invalidateQueries({ queryKey: walletKeys.all })` refresca saldo y resumen mensual.
 */
export const walletKeys = {
  all: ['wallet'] as const,
  balance: (householdId: string) => [...walletKeys.all, 'balance', householdId] as const,
  month: (householdId: string, month: string | undefined) =>
    [...walletKeys.all, 'month', householdId, month ?? 'current'] as const,
};

/** Claves de movimientos. Invalidar `all(tipo)` refresca también sus templates. */
export const movementKeys = {
  all: (type: MovementType) => [`${type}s`] as const,
  month: (type: MovementType, from: string) => [...movementKeys.all(type), from] as const,
  templates: (type: RecurringType) => [...movementKeys.all(type), 'templates'] as const,
};

/** Invalidar `categoryKeys.all` refresca también el conteo de uso. */
export const categoryKeys = {
  all: ['categories'] as const,
  usage: ['categories', 'usage'] as const,
};

/** Invalidar `invoiceKeys.all` refresca listas, detalle y mensuales. */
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
