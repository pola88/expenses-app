import Decimal from 'decimal.js';
import { activityRepository } from '@/repositories/activity.repository';
import { invoiceService } from '@/services/invoice.service';
import { getWalletSummary } from '@/services/wallet.service';
import { monthToParam } from '@/lib/month';

type CurrencySummary = {
  ingresos: number;
  gastos: number;
  cambios: number;
  resultado: number;
  saldo: number;
};

export type PublicSummary = {
  month: string;
  updated_at: string | null;
  ars: CurrencySummary;
  usd: CurrencySummary;
  invoices_pendientes: { total: number; vencidas: number };
};

const PENDING_STATES = new Set(['issued', 'partial', 'overdue']);

/**
 * The only place where money becomes `number`: the public API returns plain numbers.
 * All math happens before, with Decimal, and amounts are already rounded to 2 decimals.
 */
const toApiAmount = (value: string) => new Decimal(value).toNumber();

const ZERO: CurrencySummary = { ingresos: 0, gastos: 0, cambios: 0, resultado: 0, saldo: 0 };

/** Summary for the public API. Without household, the same shape with everything in 0. */
export async function getPublicSummary(
  householdId: string | null,
  month: Date
): Promise<PublicSummary> {
  const base = { month: monthToParam(month) };
  if (!householdId) {
    return {
      ...base,
      updated_at: null,
      ars: ZERO,
      usd: ZERO,
      invoices_pendientes: { total: 0, vencidas: 0 },
    };
  }

  const [wallet, invoices, lastDates] = await Promise.all([
    getWalletSummary(householdId, month),
    invoiceService.list(householdId),
    activityRepository.lastCreatedAt(householdId),
  ]);

  const currency = (c: 'ARS' | 'USD'): CurrencySummary => ({
    ingresos: toApiAmount(wallet.month.incomes[c]),
    gastos: toApiAmount(wallet.month.expenses[c]),
    cambios: toApiAmount(wallet.month.exchanges[c]),
    resultado: toApiAmount(wallet.month.net[c]),
    saldo: toApiAmount(wallet.balance[c]),
  });

  const pending = invoices.filter((i) => PENDING_STATES.has(i.state));
  const updatedAt = lastDates
    .filter((d): d is Date => d !== null)
    .reduce<Date | null>((max, d) => (!max || d > max ? d : max), null);

  return {
    ...base,
    updated_at: updatedAt?.toISOString() ?? null,
    ars: currency('ARS'),
    usd: currency('USD'),
    invoices_pendientes: {
      total: pending.length,
      vencidas: pending.filter((i) => i.state === 'overdue').length,
    },
  };
}
