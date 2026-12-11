import { describe, expect, it } from 'vitest';
import { debtKeys, movementKeys, walletKeys } from './query-keys';

const startsWith = (key: readonly unknown[], prefix: readonly unknown[]) =>
  prefix.every((part, i) => key[i] === part);

describe('walletKeys', () => {
  // Regression: the monthly summary used ['wallet-month', ...] and wasn't invalidated by ['wallet'].
  it('todas las keys se invalidan con walletKeys.all', () => {
    expect(startsWith(walletKeys.balance('personal'), walletKeys.all)).toBe(true);
    expect(startsWith(walletKeys.month('household', '2026-11'), walletKeys.all)).toBe(true);
    expect(startsWith(walletKeys.month('personal', undefined), walletKeys.all)).toBe(true);
  });

  it('distingue meses y vistas (personal / hogar)', () => {
    expect(walletKeys.month('personal', '2026-10')).not.toEqual(
      walletKeys.month('personal', '2026-11')
    );
    expect(walletKeys.month('personal', '2026-11')).not.toEqual(
      walletKeys.month('household', '2026-11')
    );
  });
});

describe('movementKeys y debtKeys', () => {
  it('las listas y templates de cada vista cuelgan de all(type)', () => {
    expect(
      startsWith(movementKeys.month('expense', 'household', 'x'), movementKeys.all('expense'))
    ).toBe(true);
    expect(
      startsWith(movementKeys.templates('income', 'personal'), movementKeys.all('income'))
    ).toBe(true);
  });

  it('los saldos cuelgan de debtKeys.all', () => {
    expect(startsWith(debtKeys.settlements('2026-12'), debtKeys.all)).toBe(true);
  });
});
