import { beforeEach, describe, expect, it, vi } from 'vitest';

const { db } = vi.hoisted(() => ({ db: { tx: true } }));

vi.mock('@/repositories/expense.repository', () => ({
  expenseRepository: {
    transaction: vi.fn(async (fn: (db: unknown) => unknown) => fn(db)),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    replaceShares: vi.fn(),
  },
}));
vi.mock('@/repositories/category.repository', () => ({
  categoryRepository: { findById: vi.fn(async () => ({ id: 'c1' })) },
}));
vi.mock('@/repositories/settlement.repository', () => ({
  settlementRepository: { deleteForMovement: vi.fn(), createMany: vi.fn() },
}));
vi.mock('@/repositories/user.repository', () => ({
  userRepository: {
    findMembers: vi.fn(async () => [
      { id: 'A', name: 'Ana' },
      { id: 'B', name: 'Beto' },
    ]),
  },
}));

import { expenseRepository } from '@/repositories/expense.repository';
import { settlementRepository } from '@/repositories/settlement.repository';
import { BadRequestError, NotFoundError } from '@/lib/errors';
import { expenseService } from './expense.service';

const repo = vi.mocked(expenseRepository);
const settlements = vi.mocked(settlementRepository);

const ctxA = { userId: 'A', householdId: 'h1' };
const ctxB = { userId: 'B', householdId: 'h1' };
const date = new Date(Date.UTC(2026, 11, 1));

const input = {
  amount: '700000',
  currency: 'ARS' as const,
  description: 'Alquiler',
  date,
  categoryId: 'c1',
  isRecurring: false,
  shared: false,
  settled: false,
};

/** What the DB returns after saving: the data it got, with an id. */
const saved = (data: Record<string, unknown>) =>
  ({ id: 'e1', isRecurring: false, date, currency: 'ARS', ...data }) as never;

describe('expenseService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    repo.create.mockImplementation(((data: Record<string, unknown>) =>
      Promise.resolve(saved(data))) as never);
    repo.update.mockImplementation(((_id: string, _where: unknown, data: Record<string, unknown>) =>
      Promise.resolve(
        saved({ userId: 'A', householdId: 'h1', settled: false, ...data })
      )) as never);
  });

  describe('create', () => {
    it('personal por defecto: sin household, sin reparto y sin saldos', async () => {
      await expenseService.create(input, ctxA);

      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({ householdId: null, userId: 'A', settled: false }),
        db
      );
      expect(repo.replaceShares).toHaveBeenCalledWith('e1', [], db);
      expect(settlements.createMany).not.toHaveBeenCalled();
    });

    it('compartido sin reparto: partes iguales entre los miembros', async () => {
      await expenseService.create({ ...input, shared: true }, ctxA);

      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({ householdId: 'h1', userId: 'A' }),
        db
      );
      expect(repo.replaceShares).toHaveBeenCalledWith(
        'e1',
        [
          { userId: 'A', percent: '50.00', amount: '350000.00' },
          { userId: 'B', percent: '50.00', amount: '350000.00' },
        ],
        db
      );
      expect(settlements.createMany).not.toHaveBeenCalled();
    });

    it('compartido y ya saldado: B le paga su parte a A en el momento', async () => {
      await expenseService.create({ ...input, shared: true, settled: true }, ctxA);

      expect(settlements.createMany).toHaveBeenCalledWith(
        [
          {
            fromUserId: 'B',
            toUserId: 'A',
            currency: 'ARS',
            amount: '350000.00',
            householdId: 'h1',
            createdById: 'A',
            date,
            expenseId: 'e1',
          },
        ],
        db
      );
    });

    it('"saldado" sin compartir no tiene efecto', async () => {
      await expenseService.create({ ...input, settled: true }, ctxA);

      expect(repo.create).toHaveBeenCalledWith(expect.objectContaining({ settled: false }), db);
      expect(settlements.createMany).not.toHaveBeenCalled();
    });

    it('rechaza un reparto que no suma 100 o con alguien que no es del hogar', async () => {
      const split = [
        { userId: 'A', percent: '60' },
        { userId: 'B', percent: '30' },
      ];
      await expect(
        expenseService.create({ ...input, shared: true, split }, ctxA)
      ).rejects.toBeInstanceOf(BadRequestError);
      await expect(
        expenseService.create(
          { ...input, shared: true, split: [{ userId: 'X', percent: '100' }] },
          ctxA
        )
      ).rejects.toBeInstanceOf(BadRequestError);
      expect(repo.create).not.toHaveBeenCalled();
    });
  });

  describe('acceso', () => {
    it('busca solo entre lo compartido del hogar y lo personal propio', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(expenseService.getById('e1', ctxB)).rejects.toBeInstanceOf(NotFoundError);
      expect(repo.findById).toHaveBeenCalledWith('e1', {
        OR: [{ householdId: 'h1' }, { userId: 'B', householdId: null }],
      });
    });

    it('B no puede borrar un gasto personal de A (no lo encuentra)', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(expenseService.delete('e1', ctxB)).rejects.toBeInstanceOf(NotFoundError);
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const sharedExpense = {
      id: 'e1',
      userId: 'A',
      householdId: 'h1',
      settled: false,
      amount: { toString: () => '700000.00' },
      shares: [
        { userId: 'A', percent: { toString: () => '60.00' } },
        { userId: 'B', percent: { toString: () => '40.00' } },
      ],
    };

    it('si cambia el monto, recalcula el reparto con los mismos porcentajes', async () => {
      repo.findById.mockResolvedValue(sharedExpense as never);

      await expenseService.update('e1', { amount: '1000' }, ctxB);

      expect(repo.replaceShares).toHaveBeenCalledWith(
        'e1',
        [
          { userId: 'A', percent: '60.00', amount: '600.00' },
          { userId: 'B', percent: '40.00', amount: '400.00' },
        ],
        db
      );
    });

    it('solo quien lo cargó puede pasarlo de compartido a personal', async () => {
      repo.findById.mockResolvedValue(sharedExpense as never);

      await expect(expenseService.update('e1', { shared: false }, ctxB)).rejects.toBeInstanceOf(
        BadRequestError
      );

      await expenseService.update('e1', { shared: false }, ctxA);
      expect(repo.update).toHaveBeenCalledWith(
        'e1',
        expect.anything(),
        expect.objectContaining({ householdId: null, settled: false }),
        db
      );
      expect(repo.replaceShares).toHaveBeenCalledWith('e1', [], db);
    });

    it('al marcarlo saldado reemplaza los saldos con los de su reparto', async () => {
      repo.findById.mockResolvedValue(sharedExpense as never);

      await expenseService.update('e1', { settled: true }, ctxA);

      expect(settlements.deleteForMovement).toHaveBeenCalledWith({ expenseId: 'e1' }, db);
      expect(settlements.createMany).toHaveBeenCalledWith(
        [expect.objectContaining({ fromUserId: 'B', toUserId: 'A', amount: '280000.00' })],
        db
      );
    });
  });
});
