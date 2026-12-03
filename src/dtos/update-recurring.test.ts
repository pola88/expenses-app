import { describe, expect, it } from 'vitest';
import { updateExpenseSchema } from './expense.dto';
import { updateIncomeSchema } from './income.dto';

describe('pausar y reanudar recurrentes', () => {
  it.each([updateExpenseSchema, updateIncomeSchema])('conserva solo recurringActive', (schema) => {
    expect(schema.parse({ recurringActive: false })).toEqual({ recurringActive: false });
  });
});
