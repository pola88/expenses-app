import { Prisma } from '@prisma/client';
import { userRepository } from '@/repositories/user.repository';
import { settlementRepository, type SettlementSource } from '@/repositories/settlement.repository';
import { equalSplit, splitError, type SplitEntry } from '@/lib/split';
import type { DebtFlow } from '@/lib/debt';
import { BadRequestError } from '@/lib/errors';

type CurrentShare = { userId: string; percent: { toString(): string } };

/** What a saved movement needs to know about its sharing. */
type SavedMovement = {
  userId: string;
  householdId: string | null;
  settled: boolean;
  isRecurring?: boolean;
  date: Date;
};

export const sharingService = {
  /** The given split, validated against the current members, or equal parts. */
  async resolveSplit(householdId: string, split?: SplitEntry[]): Promise<SplitEntry[]> {
    const members = await userRepository.findMembers(householdId);
    const ids = members.map((m) => m.id);
    if (!split) return equalSplit(ids);
    const error = splitError(split, ids);
    if (error) throw new BadRequestError(error);
    return split;
  },

  /** Split of a movement being edited: the new one if sent, else the one it had, else equal parts. */
  splitFor(householdId: string, split: SplitEntry[] | undefined, current: CurrentShare[]) {
    if (split || current.length === 0) return this.resolveSplit(householdId, split);
    return Promise.resolve(
      current.map((s) => ({ userId: s.userId, percent: s.percent.toString() }))
    );
  },

  /** Only who loaded a movement can turn it from personal to shared or back. */
  assertCanChangeScope(
    current: { userId: string; householdId: string | null },
    shared: boolean | undefined,
    userId: string
  ) {
    if (shared === undefined || shared === (current.householdId !== null)) return;
    if (current.userId !== userId) {
      throw new BadRequestError('Solo quien lo cargó puede cambiar si es compartido');
    }
  },

  /**
   * Rebuilds the settlements of a movement. Only a shared, settled, actual movement has them:
   * the debts its split creates, already paid.
   */
  async replaceSettlements(
    source: SettlementSource,
    movement: SavedMovement,
    debts: DebtFlow[],
    db: Prisma.TransactionClient
  ) {
    await settlementRepository.deleteForMovement(source, db);
    const { householdId, settled, isRecurring, userId, date } = movement;
    if (!householdId || !settled || isRecurring) return;
    await settlementRepository.createMany(
      debts.map((d) => ({ ...d, householdId, createdById: userId, date, ...source })),
      db
    );
  },
};
