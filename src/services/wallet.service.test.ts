import { beforeEach, describe, expect, it, vi } from 'vitest';

const { calls, prismaMock, repoMock, settlementMock } = vi.hoisted(() => {
  const calls: string[] = [];
  const prismaMock = {
    income: { groupBy: vi.fn() },
    expense: { groupBy: vi.fn() },
    currencyExchange: { groupBy: vi.fn() },
  };
  const repoMock = (name: string, rows: unknown[] = []) => ({
    findMany: vi.fn(async () => {
      calls.push(name);
      return rows;
    }),
  });
  const settlementMock = { sumByCurrency: vi.fn() };
  return { calls, prismaMock, repoMock, settlementMock };
});

vi.mock('@/services/recurring.service', () => ({
  ensureRecurringSynced: vi.fn(async () => {
    calls.push('sync');
  }),
}));

const groupBy = (name: string, rows: unknown[]) =>
  vi.fn(async () => {
    calls.push(name);
    return rows;
  });

const dec = (v: string) => ({ toString: () => v });

vi.mock('@/lib/prisma', () => ({ prisma: prismaMock }));

vi.mock('@/repositories/income.repository', () => ({ incomeRepository: repoMock('incomes') }));
vi.mock('@/repositories/expense.repository', () => ({ expenseRepository: repoMock('expenses') }));
vi.mock('@/repositories/exchange.repository', () => ({
  exchangeRepository: repoMock('exchanges'),
}));
vi.mock('@/repositories/settlement.repository', () => ({
  settlementRepository: settlementMock,
}));

import { ensureRecurringSynced } from '@/services/recurring.service';
import { incomeRepository } from '@/repositories/income.repository';
import { getWalletBalance, getWalletSummary } from './wallet.service';

const ctx = { userId: 'u1', householdId: 'h1' };
const november = new Date(Date.UTC(2026, 10, 1));

describe('wallet.service', () => {
  beforeEach(() => {
    calls.length = 0;
    vi.mocked(ensureRecurringSynced).mockClear();
    vi.mocked(incomeRepository.findMany).mockClear();

    prismaMock.income.groupBy = groupBy('incomeSums', [
      { currency: 'ARS', _sum: { amount: dec('100000.10') } },
      { currency: 'USD', _sum: { amount: dec('500') } },
    ]);
    prismaMock.expense.groupBy = groupBy('expenseSums', [
      { currency: 'ARS', _sum: { amount: dec('30000.05') } },
      { currency: 'USD', _sum: { amount: null } },
    ]);
    prismaMock.currencyExchange.groupBy = vi.fn(async (args: { by: string[] }) => {
      calls.push('exchangeSums');
      // 100 USD → 120,000 ARS
      return args.by[0] === 'fromCurrency'
        ? [{ fromCurrency: 'USD', _sum: { fromAmount: dec('100') } }]
        : [{ toCurrency: 'ARS', _sum: { toAmount: dec('120000') } }];
    });
    // Paid 5,000 ARS of debts and received 20 USD
    settlementMock.sumByCurrency.mockImplementation(async () => {
      calls.push('settlementSums');
      return [
        [{ currency: 'ARS', _sum: { amount: dec('5000') } }],
        [{ currency: 'USD', _sum: { amount: dec('20') } }],
      ];
    });
  });

  describe('getWalletBalance', () => {
    it('sincroniza recurrentes antes de calcular (fix: /saldo de Telegram)', async () => {
      await getWalletBalance(ctx);

      expect(ensureRecurringSynced).toHaveBeenCalledWith(ctx);
      expect(calls[0]).toBe('sync');
      expect(calls.slice(1)).not.toContain('sync');
    });

    it('es la plata real: todo lo que cargó el usuario más los saldos de deuda', async () => {
      const balance = await getWalletBalance(ctx);

      // ARS: 100000.10 − 30000.05 + 120000 − 5000 (debt paid) = 185000.05
      // USD: 500 − 0 − 100 + 20 (debt received) = 420
      expect(balance).toEqual({ ARS: '185000.05', USD: '420.00' });
    });

    it('filtra por el usuario, no por el household (lo compartido que cargó suma completo)', async () => {
      await getWalletBalance(ctx);

      expect(prismaMock.income.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'u1', isRecurring: false } })
      );
      expect(prismaMock.expense.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'u1', isRecurring: false } })
      );
      expect(settlementMock.sumByCurrency).toHaveBeenCalledWith('u1');
    });
  });

  describe('getWalletSummary', () => {
    it('sincroniza una sola vez y antes de cualquier lectura', async () => {
      await getWalletSummary('personal', ctx, november);

      expect(ensureRecurringSynced).toHaveBeenCalledTimes(1);
      expect(calls[0]).toBe('sync');
      expect(calls.filter((c) => c === 'sync')).toHaveLength(1);
    });

    it('personal: tiene saldo y suma los saldos de deuda del mes al resultado', async () => {
      const summary = await getWalletSummary('personal', ctx, november);

      expect(incomeRepository.findMany).toHaveBeenCalledWith({ userId: 'u1' }, expect.anything());
      expect(summary.balance).toEqual({ ARS: '185000.05', USD: '420.00' });
      expect(summary.month.settlements).toEqual({ ARS: '-5000.00', USD: '20.00' });
      expect(summary.month.net).toEqual({ ARS: '-5000.00', USD: '20.00' });
    });

    it('hogar: lee los compartidos del household, sin saldo ni deudas', async () => {
      const summary = await getWalletSummary('household', ctx, november);

      expect(incomeRepository.findMany).toHaveBeenCalledWith(
        { householdId: 'h1' },
        expect.anything()
      );
      expect(summary.balance).toBeNull();
      expect(summary.month.settlements).toEqual({ ARS: '0.00', USD: '0.00' });
      expect(calls).not.toContain('incomeSums');
      expect(calls).not.toContain('settlementSums');
    });
  });
});
