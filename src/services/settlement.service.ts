import { settlementRepository } from '@/repositories/settlement.repository';
import { userRepository } from '@/repositories/user.repository';
import type { CreateSettlementInput } from '@/dtos/settlement.dto';
import { BadRequestError, ConflictError, NotFoundError } from '@/lib/errors';
import type { HouseholdCtx } from '@/lib/scope';

export const settlementService = {
  /** Settlements of the household where the user pays or receives. */
  async list(ctx: HouseholdCtx, range: { from?: Date; to?: Date } = {}) {
    return settlementRepository.findForUser(ctx.householdId, ctx.userId, range);
  },

  /** Either side can load it; both must be current members of the household. */
  async create(input: CreateSettlementInput, ctx: HouseholdCtx) {
    const { fromUserId, toUserId } = input;
    if (fromUserId === toUserId) throw new BadRequestError('Elegí a otra persona');
    if (fromUserId !== ctx.userId && toUserId !== ctx.userId) {
      throw new BadRequestError('Solo podés saldar deudas tuyas');
    }
    const members = new Set((await userRepository.findMembers(ctx.householdId)).map((m) => m.id));
    if (!members.has(fromUserId) || !members.has(toUserId)) {
      throw new BadRequestError('Esa persona no es del hogar');
    }
    return settlementRepository.create({
      ...input,
      householdId: ctx.householdId,
      createdById: ctx.userId,
    });
  },

  /** Either side can delete it, unless it came with a movement loaded as settled. */
  async delete(id: string, ctx: HouseholdCtx) {
    const settlement = await settlementRepository.findById(id, ctx.householdId);
    if (
      !settlement ||
      (settlement.fromUserId !== ctx.userId && settlement.toUserId !== ctx.userId)
    ) {
      throw new NotFoundError('Pago no encontrado');
    }
    if (settlement.expenseId || settlement.incomeId || settlement.exchangeId) {
      throw new ConflictError(
        'Este pago vino con un movimiento saldado: editá o borrá el movimiento'
      );
    }
    return settlementRepository.delete(id, ctx.householdId);
  },
};
