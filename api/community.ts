import { randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { request, type Game, type RequestData } from '../src/models/community.js';
import { BoardError, board, digest, limit, type Query } from './_utils/board.js';
import { executeIgdbQuery } from './_utils/igdbClient.js';

const lookup = async (id: number): Promise<Game> => {
  const games = await executeIgdbQuery<{ id: number; name: string; cover?: { url: string } }[]>(
    'games',
    `fields name,cover.url; where id = ${id};`,
  );
  const item = games[0];
  if (item?.id !== id) throw new BoardError(400);
  const url = item.cover?.url;
  return {
    id,
    title: item.name,
    coverUrl: url?.startsWith('//images.igdb.com/') ? `https:${url}` : undefined,
  };
};

const moderators = () => {
  const raw = process.env.BOARD_MODERATORS;
  if (!raw) return {};
  return z.record(z.string().min(1), z.string().regex(/^[a-f0-9]{64}$/)).parse(JSON.parse(raw));
};

const parse = (req: VercelRequest) => {
  if (req.method !== 'POST') throw new BoardError(405);
  if (req.headers['x-board'] !== '1' || req.headers['sec-fetch-site'] === 'cross-site')
    throw new BoardError(403);
  const parsed = request.safeParse(req.body);
  if (!parsed.success) throw new BoardError(400);
  return parsed.data;
};

const session = (req: VercelRequest, input: RequestData) => {
  const key = 'id' in input ? `board_${input.id}` : 'board';
  const secret = input.action === 'manage' ? input.secret : undefined;
  const token = secret ? digest(secret) : req.cookies[key];
  const visitor = req.cookies.board_visitor ?? randomUUID();
  const attributes = 'Path=/api/community; Max-Age=2592000; HttpOnly; SameSite=Strict; Secure';
  const cookies = [];
  if (secret && token) cookies.push(`${key}=${token}; ${attributes}`);
  if (!req.cookies.board_visitor) cookies.push(`board_visitor=${visitor}; ${attributes}`);
  return { cookies, ownerHash: digest(token ?? ''), visitor: digest(visitor) };
};

const clientIp = (req: VercelRequest) => {
  const ip = req.headers['x-vercel-forwarded-for'] ?? req.headers['x-forwarded-for'];
  return typeof ip === 'string' ? (ip.split(',')[0] ?? '') : 'local';
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const input = parse(req);
    const url = process.env.DATABASE_URL;
    if (!url) throw new BoardError(503);
    const sql = neon(url);
    const query: Query = async (statement, params) => await sql.query(statement, params);
    await limit(query, clientIp(req), input.action);
    const { cookies, ownerHash, visitor } = session(req, input);
    const entries = Object.entries(moderators());
    const key = req.headers['x-board-key'];
    const moderator = entries.find(([, hash]) => typeof key === 'string' && digest(key) === hash)?.[0];
    const enabled = process.env.BOARD_ENABLED === 'true' && entries.length > 0;
    const result = await board({ query, lookup, moderator, ownerHash, visitor, enabled }, input);
    if (cookies.length) res.setHeader('Set-Cookie', cookies);
    res.status(200).json(result);
  } catch (error) {
    const status = error instanceof BoardError ? error.status : 503;
    if (status === 503)
      console.error('Community unavailable', error instanceof Error ? error.name : 'unknown');
    res.status(status).json({ error: 'Community request failed' });
  }
}
