import { exchangeRepository, type ExchangeShareAmount } from '@/repositories/exchange.repository';
import { CreateExchangeInput } from '@/dtos/exchange.dto';
import { NotFoundError } from '@/lib/errors';
import { accessWhere, scopeWhere, type Ctx, type HouseholdCtx, type Scope } from '@/lib/scope';
import { splitAmount, type SplitEntry } from '@/lib/split';
import { shareFlows } from '@/lib/debt';
import { sharingService } from '@/services/sharing.service';

/** Each member's part of what was given and of what was received, with the same percents. */
function exchangeShares(
  fromAmount: string,
  toAmount: string,
  split: SplitEntry[]
): ExchangeShareAmount[] {
  const from = splitAmount(fromAmount, split);
  const to = splitAmount(toAmount, split);
  return from.map((s, i) => ({
    userId: s.userId,
    percent: s.percent,
    fromAmount: s.amount,
    toAmount: to[i].amount,
  }));
}

export const exchangeService = {
  async list(scope: Scope, ctx: Ctx, filters: { from?: Date; to?: Date } = {}) {
    return exchangeRepository.findMany(scopeWhere(scope, ctx), filters);
  },

  async getById(id: string, ctx: Ctx) {
    const exchange = await exchangeRepository.findById(id, accessWhere(ctx));
    if (!exchange) throw new NotFoundError('Cambio no encontrado');
    return exchange;
  },

  /** No edit: to change the amounts, the split or whether it is shared, delete and load again. */
  async create(input: CreateExchangeInput, ctx: HouseholdCtx) {
    const { shared, split, settled, ...data } = input;
    const shares = shared
      ? exchangeShares(
          data.fromAmount,
          data.toAmount,
          await sharingService.resolveSplit(ctx.householdId, split)
        )
      : [];

    return exchangeRepository.transaction(async (db) => {
      const exchange = await exchangeRepository.create(
        {
          ...data,
          householdId: shared ? ctx.householdId : null,
          userId: ctx.userId,
          settled: shared && settled,
        },
        db
      );
      await exchangeRepository.createShares(exchange.id, shares, db);
      await sharingService.replaceSettlements(
        { exchangeId: exchange.id },
        exchange,
        shareFlows.exchange(exchange.userId, exchange.fromCurrency, exchange.toCurrency, shares),
        db
      );
      return exchange;
    });
  },

  async delete(id: string, ctx: Ctx) {
    await this.getById(id, ctx);
    return exchangeRepository.delete(id, accessWhere(ctx));
  },
};
