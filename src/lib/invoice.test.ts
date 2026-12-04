import { describe, expect, it } from 'vitest';
import Decimal from 'decimal.js';
import { invoiceState, invoiceTotals, lineAmount, nextNumber, numberPrefix } from './invoice';

describe('importes', () => {
  it('redondea cada renglón hacia arriba en el medio', () => {
    expect(lineAmount({ quantity: '0.5', rate: '0.01' }).toFixed(2)).toBe('0.01');
  });

  it('suma el ejemplo y descuenta pagos', () => {
    const lines = [
      { quantity: '1', rate: '6500' },
      { quantity: '1', rate: '120' },
    ];
    const { total, balance } = invoiceTotals(lines, [{ amount: '6000' }]);
    expect(total.toFixed(2)).toBe('6620.00');
    expect(balance.toFixed(2)).toBe('620.00');
  });

  it('un campo vacío del formulario cuenta como 0', () => {
    expect(lineAmount({ quantity: '', rate: '10' }).toFixed(2)).toBe('0.00');
  });
});

describe('número', () => {
  it('usa el año y mes de la factura', () => {
    expect(numberPrefix(new Date('2026-11-20T00:00:00Z'))).toBe('INV-2611');
  });

  it('arranca en 001, sigue del mayor e ignora otros meses', () => {
    expect(nextNumber('INV-2611', [])).toBe('INV-2611001');
    expect(nextNumber('INV-2611', ['INV-2611002', 'INV-2611001', 'INV-2610009'])).toBe(
      'INV-2611003'
    );
    expect(nextNumber('INV-2611', ['INV-2611050', 'INV-2611-X9', 'A-1'])).toBe('INV-2611051');
    expect(nextNumber('INV-2611', ['INV-2611999'])).toBe('INV-26111000');
  });
});

describe('estado', () => {
  const state = (
    paid: string,
    today: string,
    status: 'DRAFT' | 'ISSUED' | 'CANCELLED' = 'ISSUED'
  ) =>
    invoiceState({
      status,
      total: new Decimal(100),
      paid: new Decimal(paid),
      dueDate: new Date('2026-11-20T00:00:00Z'),
      today: new Date(today),
    });

  it('calcula cada estado', () => {
    expect(state('0', '2026-11-20T23:00:00Z')).toBe('issued');
    expect(state('40', '2026-11-20T10:00:00Z')).toBe('partial');
    expect(state('40', '2026-11-21T00:00:00Z')).toBe('overdue');
    expect(state('100', '2026-12-01T00:00:00Z')).toBe('paid');
    expect(state('0', '2026-12-01T00:00:00Z', 'DRAFT')).toBe('draft');
    expect(state('0', '2026-12-01T00:00:00Z', 'CANCELLED')).toBe('cancelled');
  });
});
