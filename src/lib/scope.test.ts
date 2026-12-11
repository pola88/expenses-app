import { describe, expect, it } from 'vitest';
import { accessWhere, parseScope, scopeWhere } from './scope';

describe('scopeWhere', () => {
  const ctx = { userId: 'u1', householdId: 'h1' };

  it('personal: todo lo que cargó el usuario', () => {
    expect(scopeWhere('personal', ctx)).toEqual({ userId: 'u1' });
  });

  it('hogar: los compartidos del household', () => {
    expect(scopeWhere('household', ctx)).toEqual({ householdId: 'h1' });
  });

  it('hogar sin household falla en vez de filtrar por null (que traería lo personal)', () => {
    expect(() => scopeWhere('household', { userId: 'u1', householdId: null })).toThrow();
  });
});

describe('accessWhere', () => {
  it('lo compartido del household o lo personal propio', () => {
    expect(accessWhere({ userId: 'u1', householdId: 'h1' })).toEqual({
      OR: [{ householdId: 'h1' }, { userId: 'u1', householdId: null }],
    });
  });

  it('sin household, solo lo personal propio', () => {
    expect(accessWhere({ userId: 'u1', householdId: null })).toEqual({
      userId: 'u1',
      householdId: null,
    });
  });
});

describe('parseScope', () => {
  it('personal por defecto', () => {
    expect(parseScope(null)).toBe('personal');
    expect(parseScope('cualquier')).toBe('personal');
    expect(parseScope('household')).toBe('household');
  });
});
