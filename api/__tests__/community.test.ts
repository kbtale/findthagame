import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { request, type RequestData } from '../../src/models/community.js';
import { board, digest, limit, type BoardContext } from '../_utils/board.js';

const db = new PGlite();
beforeAll(async () => {
  await db.exec(readFileSync('db/community.sql', 'utf8'));
}, 30000);
afterAll(async () => await db.close());

const secret = '1'.repeat(64);
const base: BoardContext = {
  query: async (sql, params) => (await db.query(sql, params)).rows,
  lookup: (id) => Promise.resolve({ id, title: 'Croc' }),
  ownerHash: digest(digest(secret)),
  visitor: 'player',
  enabled: true,
  moderator: undefined,
};
const call = (data: RequestData, overrides: Partial<BoardContext> = {}) =>
  board({ ...base, ...overrides }, request.parse(data));
const mod = { moderator: 'reviewer' };
const details = {
  nickname: '',
  clue: 'Purple gems',
  context: '1998',
  story: '',
  language: 'en',
} as const;
describe('Lost & Found', () => {
  it('keeps both submission types private, even at direct links', async () => {
    const id = randomUUID();
    const submit = { action: 'submit', id, secret, gameId: null, details } as const;
    await call(submit);
    await call(submit);
    const other = randomUUID();
    await call({
      ...submit,
      id: other,
      secret: '2'.repeat(64),
      gameId: 1,
      details: { ...details, story: 'Found it' },
    });
    expect((await call({ action: 'queue' }, mod)).queue).toHaveLength(2);
    await expect(call({ action: 'queue' })).rejects.toMatchObject({ status: 403 });
    expect((await call({ action: 'read', id })).rows).toEqual([]);
    expect((await call({ action: 'list', kind: 'found' })).rows).toEqual([]);
    await expect(call({ action: 'manage', id }, { ownerHash: 'wrong' })).rejects.toMatchObject({
      status: 404,
    });
    const reject = {
      action: 'decide',
      id: other,
      decision: 'reject',
      version: 1,
      reason: 'spam',
    } as const;
    await expect(call(reject)).rejects.toMatchObject({ status: 403 });
    await call(reject, mod);
    expect((await call({ action: 'read', id: other })).rows).toEqual([]);
    await call({ action: 'delete', id });
  });
  it('preserves the approved clue across rejection and resolves exactly once', async () => {
    const id = randomUUID();
    const read = async () => (await call({ action: 'read', id })).rows[0];
    const approve = { action: 'decide', id, version: 1, decision: 'approve' } as const;
    await call({ action: 'submit', id, secret, gameId: null, details });
    await call(approve, mod);
    await call({ action: 'suggest', id, gameId: 3 });
    await expect(call({ action: 'suggest', id, gameId: 3 })).rejects.toMatchObject({ status: 409 });
    expect((await call({ action: 'manage', id })).post?.suggestions).toHaveLength(1);
    const solve = { action: 'resolve', id, gameId: 3, story: 'My childhood!' } as const;
    await expect(call(solve, { ownerHash: 'wrong' })).rejects.toMatchObject({ status: 404 });
    await call(solve);
    expect(JSON.stringify(await read())).not.toContain('childhood');
    await call({ ...approve, decision: 'reject', reason: 'personal', version: 3 }, mod);
    expect((await read())?.open).toBe(true);
    await call(solve);
    await call({ ...approve, version: 5 }, mod);
    await expect(call({ ...approve, version: 5 }, mod)).rejects.toMatchObject({ status: 409 });
    expect((await read())?.card).toMatchObject({ community: true, game: { id: 3 }, clue: details.clue });
    expect((await call({ action: 'list', kind: 'lost' })).rows).toHaveLength(0);
    const found = await call({ action: 'list', kind: 'found', gameId: 3 });
    expect(found.rows).toHaveLength(1);
    const date = found.rows[0]?.published_at ?? '';
    expect((await call({ action: 'list', kind: 'found', before: { date, id } })).rows).toEqual([]);
    const reaction = { action: 'react', id, reaction: 'played', selected: true } as const;
    await call(reaction);
    await call(reaction);
    expect((await read())?.counts.played).toBe(1);
    await call({ ...reaction, selected: false });
    expect((await read())?.mine).toEqual([]);
    await call({ action: 'report', id });
    await call({ ...approve, decision: 'hide', version: 7 }, mod);
    expect(await read()).toBeUndefined();
    await call({ ...approve, decision: 'restore', version: 8 }, mod);
    await expect(call({ action: 'delete', id }, { ownerHash: 'wrong' })).rejects.toMatchObject({
      status: 409,
    });
    await call({ action: 'delete', id });
    expect(await read()).toBeUndefined();
  });
  it('validates text, identifiers and the publishing switch', async () => {
    const data = { action: 'submit', id: randomUUID(), secret, gameId: 1, details } as const;
    await expect(call(data)).rejects.toMatchObject({ status: 400 });
    await expect(call(data, { enabled: false })).rejects.toMatchObject({ status: 503 });
    for (const story of ['https://example.org', 'x'.repeat(501), 'www.example.com']) {
      expect(request.safeParse({ ...data, details: { ...details, story } }).success).toBe(false);
    }
    expect(request.safeParse({ ...data, gameId: -1 }).success).toBe(false);
    for (let i = 0; i < 5; i++) await limit(base.query, 'test', 'submit');
    await expect(limit(base.query, 'test', 'submit')).rejects.toMatchObject({ status: 429 });
  });
});
