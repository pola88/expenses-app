import { describe, expect, it } from 'vitest';
import { equalSplit, splitAmount, splitError } from './split';

describe('equalSplit', () => {
  it('reparte en partes iguales y el último se lleva el resto', () => {
    expect(equalSplit(['a', 'b'])).toEqual([
      { userId: 'a', percent: '50.00' },
      { userId: 'b', percent: '50.00' },
    ]);
    expect(equalSplit(['a', 'b', 'c']).map((s) => s.percent)).toEqual(['33.33', '33.33', '33.34']);
  });

  it('con un solo miembro es 100%', () => {
    expect(equalSplit(['a'])).toEqual([{ userId: 'a', percent: '100.00' }]);
  });
});

describe('splitAmount', () => {
  it('divide el monto con los porcentajes y suma exacto el total', () => {
    expect(splitAmount('700000', equalSplit(['a', 'b'])).map((s) => s.amount)).toEqual([
      '350000.00',
      '350000.00',
    ]);
    expect(
      splitAmount('700000', [
        { userId: 'a', percent: '60' },
        { userId: 'b', percent: '40' },
      ]).map((s) => s.amount)
    ).toEqual(['420000.00', '280000.00']);
  });

  it('redondea para abajo y el último se lleva el centavo que sobra', () => {
    expect(splitAmount('100.01', equalSplit(['a', 'b'])).map((s) => s.amount)).toEqual([
      '50.00',
      '50.01',
    ]);
    expect(splitAmount('100', equalSplit(['a', 'b', 'c'])).map((s) => s.amount)).toEqual([
      '33.33',
      '33.33',
      '33.34',
    ]);
  });
});

describe('splitError', () => {
  const members = ['a', 'b'];

  it('acepta un reparto válido', () => {
    expect(splitError(equalSplit(members), members)).toBeNull();
    expect(
      splitError(
        [
          { userId: 'a', percent: '100' },
          { userId: 'b', percent: '0' },
        ],
        members
      )
    ).toBeNull();
  });

  it('rechaza si no suma 100', () => {
    expect(
      splitError(
        [
          { userId: 'a', percent: '60' },
          { userId: 'b', percent: '30' },
        ],
        members
      )
    ).toMatch(/100%/);
  });

  it('rechaza a alguien que no es del hogar o repetido', () => {
    expect(splitError([{ userId: 'x', percent: '100' }], members)).toMatch(/no es del hogar/);
    expect(
      splitError(
        [
          { userId: 'a', percent: '50' },
          { userId: 'a', percent: '50' },
        ],
        members
      )
    ).toMatch(/repite/);
  });

  it('rechaza porcentajes fuera de rango y reparto vacío', () => {
    expect(
      splitError(
        [
          { userId: 'a', percent: '120' },
          { userId: 'b', percent: '-20' },
        ],
        members
      )
    ).toMatch(/0 a 100/);
    expect(splitError([], members)).toMatch(/vacío/);
  });
});
