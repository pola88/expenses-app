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
    net: pair('254699.75', '650.00'),
  },
};

describe('getPublicSummary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getWalletSummary.mockResolvedValue(wallet);
    mocks.listInvoices.mockResolvedValue(
      ['draft', 'issued', 'partial', 'overdue', 'overdue', 'paid', 'cancelled'].map((state) => ({
        state,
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

  it('maps the wallet summary to numbers per currency', async () => {
    const summary = await getPublicSummary('h1', december);

    expect(mocks.getWalletSummary).toHaveBeenCalledWith('h1', december);
    expect(summary.month).toBe('2026-12');
    expect(summary.ars).toEqual({
      ingresos: 380000,
      gastos: 245300.25,
      cambios: 120000,
      resultado: 254699.75,
      saldo: 512000.5,
    });
    expect(summary.usd).toEqual({
      ingresos: 1200,
      gastos: 450,
      cambios: -100,
      resultado: 650,
      saldo: 3100,
    });
  });

  it('counts only issued, partial and overdue invoices as pending', async () => {
    const summary = await getPublicSummary('h1', december);

    expect(summary.invoices_pendientes).toEqual({ total: 4, vencidas: 2 });
  });

  it('updated_at is the latest date of all sources', async () => {
    expect((await getPublicSummary('h1', december)).updated_at).toBe('2026-12-03T18:22:10.000Z');

    mocks.lastCreatedAt.mockResolvedValue([null, null, null, null, null]);
    expect((await getPublicSummary('h1', december)).updated_at).toBeNull();
  });

  it('returns 0 when there is no data', async () => {
    const zero = pair('0.00', '0.00');
    mocks.getWalletSummary.mockResolvedValue({
      balance: zero,
      month: { incomes: zero, expenses: zero, exchanges: zero, net: zero },
    });
    mocks.listInvoices.mockResolvedValue([]);

    const summary = await getPublicSummary('h1', december);

    expect(summary.ars).toEqual({ ingresos: 0, gastos: 0, cambios: 0, resultado: 0, saldo: 0 });
    expect(summary.usd.saldo).toBe(0);
    expect(summary.invoices_pendientes).toEqual({ total: 0, vencidas: 0 });
  });

  it('without household, same shape with everything in 0 and no queries', async () => {
    const summary = await getPublicSummary(null, december);

    expect(summary).toEqual({
      month: '2026-12',
      updated_at: null,
      ars: { ingresos: 0, gastos: 0, cambios: 0, resultado: 0, saldo: 0 },
      usd: { ingresos: 0, gastos: 0, cambios: 0, resultado: 0, saldo: 0 },
      invoices_pendientes: { total: 0, vencidas: 0 },
    });
    expect(mocks.getWalletSummary).not.toHaveBeenCalled();
    expect(mocks.listInvoices).not.toHaveBeenCalled();
  });
});
