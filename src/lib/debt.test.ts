import { describe, expect, it } from 'vitest';
import { netDebts, settlementFlow, shareFlows } from './debt';
import { equalSplit, splitAmount } from './split';

const half = (amount: string) => splitAmount(amount, equalSplit(['A', 'B']));

describe('deudas (ejemplo de referencia)', () => {
  it('A paga el alquiler compartido de 700.000 a 50/50: B le debe 350.000 a A', () => {
    const flows = shareFlows.expense('A', 'ARS', half('700000'));

    expect(netDebts('A', flows)).toEqual([{ userId: 'B', ARS: '350000.00', USD: '0.00' }]);
    expect(netDebts('B', flows)).toEqual([{ userId: 'A', ARS: '-350000.00', USD: '0.00' }]);
  });

  it('B salda 350.000 y la deuda queda en 0', () => {
    const flows = [
      ...shareFlows.expense('A', 'ARS', half('700000')),
      settlementFlow({ fromUserId: 'B', toUserId: 'A', currency: 'ARS', amount: '350000' }),
    ];

    expect(netDebts('A', flows)).toEqual([]);
    expect(netDebts('B', flows)).toEqual([]);
  });

  it('a 60/40, B debe 280.000', () => {
    const shares = splitAmount('700000', [
      { userId: 'A', percent: '60' },
      { userId: 'B', percent: '40' },
    ]);
    expect(netDebts('A', shareFlows.expense('A', 'ARS', shares))).toEqual([
      { userId: 'B', ARS: '280000.00', USD: '0.00' },
    ]);
  });

  it('cargado como saldado: los saldos son los mismos flujos y la deuda da 0', () => {
    const debts = shareFlows.expense('A', 'ARS', half('700000'));
    const settlements = debts.map(settlementFlow);

    expect(netDebts('A', [...debts, ...settlements])).toEqual([]);
  });
});

describe('deudas por tipo de movimiento', () => {
  it('ingreso compartido: el que lo cobra le debe su parte al otro', () => {
    const flows = shareFlows.income('A', 'USD', half('1000'));
    expect(netDebts('A', flows)).toEqual([{ userId: 'B', ARS: '0.00', USD: '-500.00' }]);
  });

  it('cambio compartido: deudas en las dos monedas, sin mezclarlas', () => {
    // A sells 100 USD for 120,000 ARS, 50/50
    const shares = [
      { userId: 'A', fromAmount: '50.00', toAmount: '60000.00' },
      { userId: 'B', fromAmount: '50.00', toAmount: '60000.00' },
    ];
    const flows = shareFlows.exchange('A', 'USD', 'ARS', shares);

    // B owes A 50 USD; A owes B 60,000 ARS
    expect(netDebts('A', flows)).toEqual([{ userId: 'B', ARS: '-60000.00', USD: '50.00' }]);
  });

  it('suma movimientos de los dos lados y compensa por moneda', () => {
    const flows = [
      ...shareFlows.expense('A', 'ARS', half('1000')), // B owes A 500
      ...shareFlows.expense('B', 'ARS', half('400')), // A owes B 200
    ];
    expect(netDebts('A', flows)).toEqual([{ userId: 'B', ARS: '300.00', USD: '0.00' }]);
  });

  it('la parte propia y los flujos de otros miembros no cuentan', () => {
    const flows = shareFlows.expense('B', 'ARS', splitAmount('900', equalSplit(['A', 'B', 'C'])));
    // 33.33% of 900 = 299.97; the last member (C) takes the remainder: 300.06
    expect(netDebts('A', flows)).toEqual([{ userId: 'B', ARS: '-299.97', USD: '0.00' }]);
    expect(netDebts('C', flows)).toEqual([{ userId: 'B', ARS: '-300.06', USD: '0.00' }]);
  });
});
