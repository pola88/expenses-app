import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { db } = vi.hoisted(() => ({ db: { tx: true } }));

vi.mock('@/repositories/income.repository', () => ({
  incomeRepository: {
    transaction: vi.fn(async (fn: (db: unknown) => unknown) => fn(db)),
    findActiveTemplates: vi.fn(),
    findInstancesForMonth: vi.fn(),
    createRecurringInstances: vi.fn(),
    replaceShares: vi.fn(),
  },
}));
vi.mock('@/repositories/settlement.repository', () => ({
  settlementRepository: { deleteForMovement: vi.fn(), createMany: vi.fn() },
}));
vi.mock('@/repositories/user.repository', () => ({ userRepository: { findMembers: vi.fn() } }));

import { incomeRepository } from '@/repositories/income.repository';
import { settlementRepository } from '@/repositories/settlement.repository';
import { incomeService } from './income.service';

const repo = vi.mocked(incomeRepository);
const settlements = vi.mocked(settlementRepository);
const ctx = { userId: 'u1', householdId: 'h1' };

const template = (id: string, recurringDay: number, extra: object = {}) => ({
  id,
  recurringDay,
  amount: { toString: () => '1000.00' },
  currency: 'ARS' as const,
  description: `Template ${id}`,
  userId: 'u1',
  householdId: null,
  settled: false,
  shares: [],
  ...extra,
});

describe('incomeService.syncRecurringIncomes', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 8, 12)); // Nov 8 2026, local time
    vi.clearAllMocks();
    repo.createRecurringInstances.mockResolvedValue([] as never);
  });
  afterEach(() => vi.useRealTimers());

  it('lee los templates compartidos del household y los personales del usuario', async () => {
    repo.findActiveTemplates.mockResolvedValue([]);

    await incomeService.syncRecurringIncomes(ctx);

    expect(repo.findActiveTemplates).toHaveBeenCalledWith({
      OR: [{ householdId: 'h1' }, { userId: 'u1', householdId: null }],
    });
  });

  it('crea las instancias faltantes con período y el scope del template, en un solo createMany', async () => {
    repo.findActiveTemplates.mockResolvedValue([template('a', 5), template('b', 25)] as never);
    repo.findInstancesForMonth.mockResolvedValue([{ recurringSourceId: 'a' }] as never);

    await incomeService.syncRecurringIncomes(ctx);

    expect(repo.findInstancesForMonth).toHaveBeenCalledWith(['a', 'b'], 2026, 10);
    expect(repo.createRecurringInstances).toHaveBeenCalledTimes(1);
    expect(repo.createRecurringInstances).toHaveBeenCalledWith(
      [
        {
          amount: '1000.00',
          currency: 'ARS',
          description: 'Template b',
          date: new Date(Date.UTC(2026, 10, 25)),
          householdId: null,
          userId: 'u1',
          settled: false,
          recurringSourceId: 'b',
          recurringPeriod: '2026-11',
        },
      ],
      db
    );
    // Personal: no split
    expect(repo.replaceShares).not.toHaveBeenCalled();
  });

  it('una instancia de un template compartido copia su reparto y, si es saldado, sus saldos', async () => {
    const shares = [
      { userId: 'u1', percent: { toString: () => '50.00' }, amount: { toString: () => '500.00' } },
      { userId: 'u2', percent: { toString: () => '50.00' }, amount: { toString: () => '500.00' } },
    ];
    repo.findActiveTemplates.mockResolvedValue([
      template('t', 5, { householdId: 'h1', settled: true, shares }),
    ] as never);
    repo.findInstancesForMonth.mockResolvedValue([]);
    const date = new Date(Date.UTC(2026, 10, 5));
    repo.createRecurringInstances.mockResolvedValue([
      {
        id: 'i1',
        recurringSourceId: 't',
        userId: 'u1',
        householdId: 'h1',
        settled: true,
        isRecurring: false,
        currency: 'ARS',
        date,
      },
    ] as never);

    await incomeService.syncRecurringIncomes(ctx);

    expect(repo.replaceShares).toHaveBeenCalledWith(
      'i1',
      [
        { userId: 'u1', percent: '50.00', amount: '500.00' },
        { userId: 'u2', percent: '50.00', amount: '500.00' },
      ],
      db
    );
    // Income: who received it (u1) pays u2 their part
    expect(settlements.createMany).toHaveBeenCalledWith(
      [
        {
          fromUserId: 'u1',
          toUserId: 'u2',
          currency: 'ARS',
          amount: '500.00',
          householdId: 'h1',
          createdById: 'u1',
          date,
          incomeId: 'i1',
        },
      ],
      db
    );
  });

  it('si otro request ya creó la instancia (skipDuplicates), no duplica el reparto', async () => {
    repo.findActiveTemplates.mockResolvedValue([template('t', 5, { householdId: 'h1' })] as never);
    repo.findInstancesForMonth.mockResolvedValue([]);
    repo.createRecurringInstances.mockResolvedValue([] as never);

    await incomeService.syncRecurringIncomes(ctx);

    expect(repo.replaceShares).not.toHaveBeenCalled();
    expect(settlements.createMany).not.toHaveBeenCalled();
  });

  it('no escribe nada si todas las instancias existen', async () => {
    repo.findActiveTemplates.mockResolvedValue([template('a', 5)] as never);
    repo.findInstancesForMonth.mockResolvedValue([{ recurringSourceId: 'a' }] as never);

    await incomeService.syncRecurringIncomes(ctx);

    expect(repo.createRecurringInstances).not.toHaveBeenCalled();
  });

  it('no consulta instancias si no hay templates activos', async () => {
    repo.findActiveTemplates.mockResolvedValue([]);

    await incomeService.syncRecurringIncomes(ctx);

    expect(repo.findInstancesForMonth).not.toHaveBeenCalled();
    expect(repo.createRecurringInstances).not.toHaveBeenCalled();
  });
});
