import Decimal from 'decimal.js';
import { activityRepository } from '@/repositories/activity.repository';
import { invoiceService } from '@/services/invoice.service';
import { getWalletSummary } from '@/services/wallet.service';
import { monthToParam } from '@/lib/month';
import type { Ctx } from '@/lib/scope';

type CurrencySummary = {
  ingresos: number;
  gastos: number;
  cambios: number;
  /** Debts paid (−) and received (+) in the month. */
  deudas: number;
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

/**
 * Summary for the public API: only the key owner's personal view (their real money, with the
 * shared movements they loaded and their settled debts). Works without a household too.
 */
export async function getPublicSummary(ctx: Ctx, month: Date): Promise<PublicSummary> {
  const [wallet, invoices, lastDates] = await Promise.all([
    getWalletSummary('personal', ctx, month),
    ctx.householdId ? invoiceService.list(ctx.householdId) : [],
    activityRepository.lastCreatedAt(ctx.userId),
  ]);
  const balance = wallet.balance ?? { ARS: '0', USD: '0' };

  const currency = (c: 'ARS' | 'USD'): CurrencySummary => ({
    ingresos: toApiAmount(wallet.month.incomes[c]),
    gastos: toApiAmount(wallet.month.expenses[c]),
    cambios: toApiAmount(wallet.month.exchanges[c]),
    deudas: toApiAmount(wallet.month.settlements[c]),
    resultado: toApiAmount(wallet.month.net[c]),
    saldo: toApiAmount(balance[c]),
  });

  // Only invoices the user issued
  const pending = invoices.filter((i) => i.user.id === ctx.userId && PENDING_STATES.has(i.state));
  const updatedAt = lastDates
    .filter((d): d is Date => d !== null)
    .reduce<Date | null>((max, d) => (!max || d > max ? d : max), null);

  return {
    month: monthToParam(month),
    updated_at: updatedAt?.toISOString() ?? null,
    ars: currency('ARS'),
    usd: currency('USD'),
    invoices_pendientes: {
      total: pending.length,
      vencidas: pending.filter((i) => i.state === 'overdue').length,
    },
  };
}
