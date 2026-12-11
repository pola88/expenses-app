import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';

const clients = vi.hoisted(() => ({ findById: vi.fn() }));
const repo = vi.hoisted(() => ({
  transaction: vi.fn(),
  lock: vi.fn(),
  findById: vi.fn(),
  findNumbers: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
  delete: vi.fn(),
  findActiveTemplates: vi.fn(),
  claimPeriod: vi.fn(),
  createPayment: vi.fn(),
  deletePayment: vi.fn(),
  createIncome: vi.fn(),
  deleteIncome: vi.fn(),
  findLinkableIncomes: vi.fn(),
}));
vi.mock('@/repositories/invoice.repository', () => ({ invoiceRepository: repo }));
vi.mock('@/repositories/client.repository', () => ({ clientRepository: clients }));

import { createInvoiceSchema } from '@/dtos/invoice.dto';
import { invoiceService } from './invoice.service';

const party = {
  name: 'Ana',
  address: 'Calle 1',
  city: 'Austin',
  state: null,
  postalCode: null,
  country: 'US',
  taxId: null,
  email: 'ana@example.com',
};
const record = (extra: object = {}) => ({
  id: 'f1',
  number: 'INV-2611001',
  status: 'ISSUED',
  currency: 'USD',
  date: new Date('2026-11-20T00:00:00Z'),
  dueDate: new Date('2026-11-30T00:00:00Z'),
  issuerSnapshot: null,
  clientSnapshot: party,
  isRecurring: false,
  recurringDay: null,
  recurringActive: true,
  lastGeneratedPeriod: null,
  householdId: 'h1',
  userId: 'u1',
  user: { id: 'u1', name: 'Ana', issuerProfile: party },
  clientId: 'c1',
  client: party,
  lines: [{ id: 'l1', description: 'Servicio', quantity: '1', rate: '100', position: 0 }],
  payments: [],
  ...extra,
});
const payment = { amount: '60', date: new Date('2026-11-25'), incomeMode: 'none' as const };

beforeEach(() => {
  vi.resetAllMocks();
  repo.transaction.mockImplementation((fn) => fn({}));
  repo.findById.mockResolvedValue(record());
});

describe('pagos', () => {
  const ctx = { userId: 'u2', householdId: 'h1' };

  it('rechaza un pago mayor a lo que falta', async () => {
    repo.findById.mockResolvedValue(record({ payments: [{ amount: '50' }] }));
    await expect(invoiceService.addPayment('f1', payment, ctx)).rejects.toThrow('mayor');
    expect(repo.createPayment).not.toHaveBeenCalled();
  });

  it('crea el ingreso con los datos de la factura, personal del emisor', async () => {
    repo.createIncome.mockResolvedValue({ id: 'i1' });
    // u2 registers the payment, but the invoice was issued by u1
    await invoiceService.addPayment('f1', { ...payment, incomeMode: 'create' }, ctx);
    expect(repo.createIncome.mock.calls[0][0]).toEqual({
      amount: '60',
      currency: 'USD',
      description: expect.any(String),
      date: payment.date,
      userId: 'u1',
    });
    expect(repo.createPayment.mock.calls[0][0]).toMatchObject({
      incomeId: 'i1',
      incomeCreated: true,
    });
  });

  it('rechaza un ingreso ajeno o ya usado: lo busca entre los que ve quien registra el pago', async () => {
    repo.findLinkableIncomes.mockResolvedValue([]);
    await expect(
      invoiceService.addPayment('f1', { ...payment, incomeMode: 'link', incomeId: 'x' }, ctx)
    ).rejects.toThrow('no disponible');
    expect(repo.findLinkableIncomes).toHaveBeenCalledWith(
      { OR: [{ householdId: 'h1' }, { userId: 'u2', householdId: null }] },
      'USD',
      expect.anything(),
      'x'
    );
  });

  it('no borra un ingreso que el pago no creó', async () => {
    repo.findById.mockResolvedValue(
      record({ payments: [{ id: 'p1', amount: '60', incomeId: 'i1', incomeCreated: false }] })
    );
    await invoiceService.deletePayment('f1', 'p1', true, 'h1');
    expect(repo.deletePayment).toHaveBeenCalled();
    expect(repo.deleteIncome).not.toHaveBeenCalled();
  });
});

describe('emitir y anular', () => {
  it('reintenta si el número ya se usó', async () => {
    const draft = record({ status: 'DRAFT', number: null });
    repo.findById.mockResolvedValue(draft);
    repo.findNumbers.mockResolvedValueOnce([]).mockResolvedValueOnce([{ number: 'INV-2611001' }]);
    repo.update
      .mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: '5' })
      )
      .mockImplementationOnce(async (_id, _h, data) => ({ ...draft, ...data }));
    const issued = await invoiceService.issue('f1', 'h1');
    expect(issued.number).toBe('INV-2611002');
  });

  it('no emite sin datos del emisor', async () => {
    repo.findById.mockResolvedValue(
      record({ status: 'DRAFT', user: { id: 'u1', name: 'Ana', issuerProfile: null } })
    );
    await expect(invoiceService.issue('f1', 'h1')).rejects.toThrow('Faltan');
  });

  it('no anula con pagos ni borra una emitida', async () => {
    repo.findById.mockResolvedValue(record({ payments: [{ amount: '1' }] }));
    await expect(invoiceService.cancel('f1', 'h1')).rejects.toThrow('pagos');
    await expect(invoiceService.delete('f1', 'h1')).rejects.toThrow('borradores');
  });
});

describe('factura mensual', () => {
  const today = new Date(2026, 11, 3);
  const template = record({ status: 'DRAFT', isRecurring: true, recurringDay: 31 });

  it('crea el borrador con el día elegido y el mismo plazo', async () => {
    repo.findActiveTemplates.mockResolvedValue([template]);
    repo.claimPeriod.mockResolvedValue({ count: 1 });
    await invoiceService.syncRecurring('h1', today);
    const data = repo.create.mock.calls[0][0];
    expect(data.date.toISOString()).toBe('2026-12-31T00:00:00.000Z');
    expect(data.dueDate.toISOString()).toBe('2027-01-10T00:00:00.000Z');
  });

  it('no recrea un mes ya generado, aunque se haya borrado el borrador', async () => {
    repo.findActiveTemplates.mockResolvedValue([{ ...template, lastGeneratedPeriod: '2026-12' }]);
    await invoiceService.syncRecurring('h1', today);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('si otro pedido ganó, no duplica', async () => {
    repo.findActiveTemplates.mockResolvedValue([template]);
    repo.claimPeriod.mockResolvedValue({ count: 0 });
    await invoiceService.syncRecurring('h1', today);
    expect(repo.create).not.toHaveBeenCalled();
  });
});

describe('campos personalizados', () => {
  it('una factura emitida antes de que existieran se puede abrir', async () => {
    const invoice = await invoiceService.getById('f1', 'h1');
    expect(invoice.client.customFields).toEqual([]);
  });
});

describe('número escrito a mano', () => {
  const unique = () =>
    new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: '5' });

  it('al emitir se respeta', async () => {
    const draft = record({ status: 'DRAFT', number: 'A-77' });
    repo.findById.mockResolvedValue(draft);
    repo.update.mockImplementation(async (_id, _h, data) => ({ ...draft, ...data }));
    expect((await invoiceService.issue('f1', 'h1')).number).toBe('A-77');
    expect(repo.findNumbers).not.toHaveBeenCalled();
  });

  it('si ya existe, avisa', async () => {
    clients.findById.mockResolvedValue({ id: 'c1', archivedAt: null });
    repo.create.mockRejectedValue(unique());
    const input = createInvoiceSchema.parse({
      clientId: 'c1',
      number: ' inv-9 ',
      currency: 'USD',
      date: '2026-12-03',
      dueDate: '2026-12-03',
      lines: [{ description: 'x', quantity: '1', rate: '1' }],
    });
    expect(input.number).toBe('INV-9');
    await expect(invoiceService.create(input, 'h1', 'u1')).rejects.toThrow('ya existe');
  });
});
