import { describe, expect, it } from 'vitest';
import { takeSharedTag } from './sharing';

describe('takeSharedTag', () => {
  it('detecta #hogar en cualquier lugar y lo saca del texto', () => {
    expect(takeSharedTag('comida delivery #hogar')).toEqual({
      shared: true,
      text: 'comida delivery',
    });
    expect(takeSharedTag('#Hogar alquiler')).toEqual({ shared: true, text: 'alquiler' });
    expect(takeSharedTag('alquiler #hogar marzo')).toEqual({
      shared: true,
      text: 'alquiler marzo',
    });
  });

  it('sin el tag es personal y no toca el texto', () => {
    expect(takeSharedTag('comida')).toEqual({ shared: false, text: 'comida' });
    expect(takeSharedTag('#hogares')).toEqual({ shared: false, text: '#hogares' });
  });
});
