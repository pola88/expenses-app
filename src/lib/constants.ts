export const PAGE_SIZE = 10;

export const CURRENCY_OPTIONS: { value: 'ARS' | 'USD'; label: string }[] = [
  { value: 'ARS', label: 'ARS' },
  { value: 'USD', label: 'USD' },
];

export const MONTH_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
