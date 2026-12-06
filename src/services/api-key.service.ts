import { createHash, randomBytes } from 'crypto';
import { apiKeyRepository } from '@/repositories/api-key.repository';
import { BadRequestError, NotFoundError } from '@/lib/errors';
import type { ApiKey, CreatedApiKey } from '@/types/api-key';

const KEY_PREFIX = 'ek_';
const PREFIX_LENGTH = KEY_PREFIX.length + 6;
const MAX_KEYS_PER_USER = 10;
const LAST_USED_THROTTLE_MS = 60_000;

const hashKey = (key: string) => createHash('sha256').update(key).digest('hex');

const toApiKey = (
  row: Omit<ApiKey, 'lastUsedAt' | 'createdAt'> & {
    lastUsedAt: Date | null;
    createdAt: Date;
  }
): ApiKey => ({
  id: row.id,
  name: row.name,
  prefix: row.prefix,
  lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
});

export const apiKeyService = {
  list: async (userId: string): Promise<ApiKey[]> =>
    (await apiKeyRepository.listByUser(userId)).map(toApiKey),

  async create(userId: string, name: string): Promise<CreatedApiKey> {
    if ((await apiKeyRepository.countByUser(userId)) >= MAX_KEYS_PER_USER) {
      throw new BadRequestError(`Máximo ${MAX_KEYS_PER_USER} API keys por usuario`);
    }
    const key = KEY_PREFIX + randomBytes(32).toString('base64url');
    const row = await apiKeyRepository.create({
      userId,
      name,
      keyHash: hashKey(key),
      prefix: key.slice(0, PREFIX_LENGTH),
    });
    return { ...toApiKey(row), key };
  },

  async revoke(id: string, userId: string) {
    const { count } = await apiKeyRepository.deleteByIdAndUser(id, userId);
    if (count === 0) throw new NotFoundError('API key no encontrada');
  },

  /** Owner of the key and their current household, or null if the key is unknown. */
  async authenticate(rawKey: string) {
    if (!rawKey.startsWith(KEY_PREFIX)) return null;
    const found = await apiKeyRepository.findByHash(hashKey(rawKey));
    if (!found) return null;

    const now = Date.now();
    if (!found.lastUsedAt || now - found.lastUsedAt.getTime() > LAST_USED_THROTTLE_MS) {
      // Best effort: a failed write must not block the request.
      await apiKeyRepository.touchLastUsed(found.id).catch(() => null);
    }

    return { userId: found.userId, householdId: found.user.householdId };
  },
};
