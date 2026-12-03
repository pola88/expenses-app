import { describe, expect, it } from 'vitest';
import { computeExchange } from './exchange';

const base = { fromCurrency: 'USD', commissionType: 'pct' } as const;

describe('computeExchange', () => {
  it('vende USD con comisión en porcentaje', () => {
    const r = computeExchange({
      ...base,
      fromAmount: '300',
      exchangeRate: '1310',
      commissionValue: '0.5',
    });
    expect(r.gross.toFixed(2)).toBe('393000.00');
    expect(r.commission.toFixed(2)).toBe('1965.00');
    expect(r.receives.toFixed(2)).toBe('391035.00');
  });

  it('compra USD con comisión fija', () => {
    const r = computeExchange({
      fromCurrency: 'ARS',
      commissionType: 'fixed',
      fromAmount: '260000',
      exchangeRate: '1300',
      commissionValue: '5',
    });
    expect(r.receives.toFixed(2)).toBe('195.00');
  });

  it('devuelve cero si falta un dato o es inválido', () => {
    expect(computeExchange(base).receives.isZero()).toBe(true);
    expect(
      computeExchange({ ...base, fromAmount: '-', exchangeRate: '1300' }).receives.isZero()
    ).toBe(true);
  });

  it('nunca recibe menos de cero', () => {
    const r = computeExchange({
      ...base,
      commissionType: 'fixed',
      fromAmount: '1',
      exchangeRate: '10',
      commissionValue: '50',
    });
    expect(r.receives.isZero()).toBe(true);
  });
});
