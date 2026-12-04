import { useMemo } from 'react';
import Decimal from 'decimal.js';
import type { MovementExchange } from '@/types/movement';

/** USD sold, USD bought and average selling rate (ARS received per USD). */
export const useExchangeTotals = (exchanges: MovementExchange[]) =>
  useMemo(() => {
    const sales = exchanges.filter((x) => x.fromCurrency === 'USD');
    const purchases = exchanges.filter((x) => x.toCurrency === 'USD');
    const sum = (items: MovementExchange[], field: 'fromAmount' | 'toAmount') =>
      items.reduce((acc, x) => acc.plus(x[field]), new Decimal(0));

    const sold = sum(sales, 'fromAmount');
    return {
      sold,
      bought: sum(purchases, 'toAmount'),
      averageRate: sold.isZero() ? null : sum(sales, 'toAmount').div(sold),
    };
  }, [exchanges]);
