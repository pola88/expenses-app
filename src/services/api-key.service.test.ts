import { createHash } from 'crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Row = {
  id: string;
  userId: string;
  name: string;
  keyHash: string;
  prefix: string;
  lastUsedAt: Date | null;
  createdAt: Date;
};

const { rows, households, repo } = vi.hoisted(() => {
  const rows: Row[] = [];
  const households = new Map<string, string | null>();
  const pick = ({ id, name, prefix, lastUsedAt, createdAt }: Row) => ({
    id,
    name,
    prefix,
    lastUsedAt,
    createdAt,
  });
  const repo = {
    create: vi.fn(async (data: Pick<Row, 'userId' | 'name' | 'keyHash' | 'prefix'>) => {
      const row = { ...data, id: `k${rows.length + 1}`, lastUsedAt: null, createdAt: new Date() };
      rows.push(row);
      return pick(row);
    }),
    findByHash: vi.fn(async (keyHash: string) => {
      const row = rows.find((r) => r.keyHash === keyHash);
      return row ? { ...row, user: { householdId: households.get(row.userId) ?? null } } : null;
    }),
    listByUser: vi.fn(async (userId: string) => rows.filter((r) => r.userId === userId).map(pick)),
    countByUser: vi.fn(async (userId: string) => rows.filter((r) => r.userId === userId).length),
    deleteByIdAndUser: vi.fn(async (id: string, userId: string) => {
      const i = rows.findIndex((r) => r.id === id && r.userId === userId);
      if (i >= 0) rows.splice(i, 1);
      return { count: i >= 0 ? 1 : 0 };
    }),
    touchLastUsed: vi.fn(async (id: string) => {
      const row = rows.find((r) => r.id === id);
      if (row) row.lastUsedAt = new Date();
    }),
  };
  return { rows, households, repo };
});

vi.mock('@/repositories/api-key.repository', () => ({ apiKeyRepository: repo }));

import { BadRequestError, NotFoundError } from '@/lib/errors';
import { apiKeyService } from './api-key.service';

describe('apiKeyService', () => {
  beforeEach(() => {
    rows.length = 0;
    households.clear();
    households.set('u1', 'h1');
    households.set('u2', 'h2');
    vi.clearAllMocks();
  });

  it('create returns the plain key once and stores only its hash', async () => {
    const created = await apiKeyService.create('u1', 'n8n');

    expect(created.key).toMatch(/^ek_[\w-]{43}$/);
    expect(created.prefix).toBe(created.key.slice(0, 9));
    expect(rows[0].keyHash).toBe(createHash('sha256').update(created.key).digest('hex'));
    expect(JSON.stringify(rows)).not.toContain(created.key);
    expect(await apiKeyService.list('u1')).toEqual([
      expect.not.objectContaining({ key: expect.anything() }),
    ]);
  });

  it('authenticate resolves the owner and their current household', async () => {
    const { key } = await apiKeyService.create('u1', 'n8n');

    expect(await apiKeyService.authenticate(key)).toEqual({ userId: 'u1', householdId: 'h1' });

    // The scope follows the user, it's not stored in the key
    households.set('u1', 'h9');
    expect(await apiKeyService.authenticate(key)).toEqual({ userId: 'u1', householdId: 'h9' });

    households.set('u1', null);
    expect(await apiKeyService.authenticate(key)).toEqual({ userId: 'u1', householdId: null });
  });

  it('authenticate rejects unknown and revoked keys', async () => {
    const { id, key } = await apiKeyService.create('u1', 'n8n');

    expect(await apiKeyService.authenticate('ek_nope')).toBeNull();
    expect(await apiKeyService.authenticate('not-a-key')).toBeNull();

    await apiKeyService.revoke(id, 'u1');
    expect(await apiKeyService.authenticate(key)).toBeNull();
  });

  it('updates lastUsedAt at most once per minute', async () => {
    const { key } = await apiKeyService.create('u1', 'n8n');

    await apiKeyService.authenticate(key);
    await apiKeyService.authenticate(key);

    expect(repo.touchLastUsed).toHaveBeenCalledTimes(1);
  });

  it("can't revoke another user's key", async () => {
    const { id, key } = await apiKeyService.create('u1', 'n8n');

    await expect(apiKeyService.revoke(id, 'u2')).rejects.toBeInstanceOf(NotFoundError);
    expect(await apiKeyService.authenticate(key)).not.toBeNull();
  });

  it('limits keys per user to 10', async () => {
    for (let i = 0; i < 10; i++) await apiKeyService.create('u1', `k${i}`);

    await expect(apiKeyService.create('u1', 'one more')).rejects.toBeInstanceOf(BadRequestError);
    await expect(apiKeyService.create('u2', 'other user')).resolves.toBeDefined();
  });
});
