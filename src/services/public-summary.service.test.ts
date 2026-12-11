import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WalletSummary } from '@/services/wallet.service';

const { mocks } = vi.hoisted(() => ({
  mocks: {
    getWalletSummary: vi.fn(),
    listInvoices: vi.fn(),
    lastCreatedAt: vi.fn(),
  },
}));

vi.mock('@/services/wallet.service', () => ({ getWalletSummary: mocks.getWalletSummary }));
vi.mock('@/services/invoice.service', () => ({ invoiceService: { list: mocks.listInvoices } }));
vi.mock('@/repositories/activity.repository', () => ({
  activityRepository: { lastCreatedAt: mocks.lastCreatedAt },
}));

import { getPublicSummary } from './public-summary.service';

const december = new Date(Date.UTC(2026, 11, 1));

const pair = (ARS: string, USD: string) => ({ ARS, USD });

const wallet: WalletSummary = {
  balance: pair('512000.50', '3100.00'),
  month: {
    incomes: pair('380000.00', '1200.00'),
    expenses: pair('245300.25', '450.00'),
    exchanges: pair('120000.00', '-100.00'),
    settlements: pair('-50000.00', '0.00'),
    net: pair('204699.75', '650.00'),
  },
};

const ctx = { userId: 'u1', householdId: 'h1' };

describe('getPublicSummary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getWalletSummary.mockResolvedValue(wallet);
    mocks.listInvoices.mockResolvedValue(
      ['draft', 'issued', 'partial', 'overdue', 'overdue', 'paid', 'cancelled'].map((state) => ({
        state,
        user: { id: 'u1' },
      }))
    );
    mocks.lastCreatedAt.mockResolvedValue([
      new Date('2026-12-01T10:00:00Z'),
      new Date('2026-12-03T18:22:10Z'),
      null,
      new Date('2026-11-20T00:00:00Z'),
      null,
    ]);
  });

  it('maps the personal wallet summary to numbers per currency', async () => {
    const summary = await getPublicSummary(ctx, december);

    expect(mocks.getWalletSummary).toHaveBeenCalledWith('personal', ctx, december);
    expect(mocks.lastCreatedAt).toHaveBeenCalledWith('u1');
    expect(summary.month).toBe('2026-12');
    expect(summary.ars).toEqual({
      ingresos: 380000,
      gastos: 245300.25,
      cambios: 120000,
      deudas: -50000,
      resultado: 204699.75,
      saldo: 512000.5,
    });
    expect(summary.usd).toEqual({
      ingresos: 1200,
      gastos: 450,
      cambios: -100,
      deudas: 0,
      resultado: 650,
      saldo: 3100,
    });
  });

  it('counts only issued, partial and overdue invoices as pending', async () => {
    const summary = await getPublicSummary(ctx, december);

    expect(summary.invoices_pendientes).toEqual({ total: 4, vencidas: 2 });
  });

  it('counts only the invoices the key owner issued', async () => {
    mocks.listInvoices.mockResolvedValue([
      { state: 'issued', user: { id: 'u1' } },
      { state: 'overdue', user: { id: 'u2' } },
    ]);

    const summary = await getPublicSummary(ctx, december);

    expect(summary.invoices_pendientes).toEqual({ total: 1, vencidas: 0 });
  });

  it('updated_at is the latest date of all sources', async () => {
    expect((await getPublicSummary(ctx, december)).updated_at).toBe('2026-12-03T18:22:10.000Z');

    mocks.lastCreatedAt.mockResolvedValue([null, null, null, null, null]);
    expect((await getPublicSummary(ctx, december)).updated_at).toBeNull();
  });

  it('returns 0 when there is no data', async () => {
    const zero = pair('0.00', '0.00');
    mocks.getWalletSummary.mockResolvedValue({
      balance: zero,
      month: { incomes: zero, expenses: zero, exchanges: zero, settlements: zero, net: zero },
    });
    mocks.listInvoices.mockResolvedValue([]);

    const summary = await getPublicSummary(ctx, december);

    expect(summary.ars).toEqual({
      ingresos: 0,
      gastos: 0,
      cambios: 0,
      deudas: 0,
      resultado: 0,
      saldo: 0,
    });
    expect(summary.usd.saldo).toBe(0);
    expect(summary.invoices_pendientes).toEqual({ total: 0, vencidas: 0 });
  });

  it('without household: still the personal summary, with no invoices', async () => {
    const noHousehold = { userId: 'u1', householdId: null };
    const summary = await getPublicSummary(noHousehold, december);

    expect(mocks.getWalletSummary).toHaveBeenCalledWith('personal', noHousehold, december);
    expect(mocks.listInvoices).not.toHaveBeenCalled();
    expect(summary.ars.saldo).toBe(512000.5);
    expect(summary.invoices_pendientes).toEqual({ total: 0, vencidas: 0 });
  });
});
