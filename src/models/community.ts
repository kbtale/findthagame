import { z } from 'zod';

export const languages = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh', 'ru', 'ar'] as const;
export const reactions = ['played', 'laugh', 'remember'] as const;
export const decisions = ['approve', 'reject', 'hide', 'restore', 'dismiss', 'remove'] as const;
export const reasons = ['spam', 'personal', 'offTopic', 'unsafe'] as const;

const plain = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(
      (value) =>
        !/(?:https?:|www\.|[\w.-]+@\w+\.|[\w-]+\.[a-z]{2,}\b|\p{Cc}(?<![\n\r\t]))/iu.test(value),
    );
const gameId = z.int().positive().max(2147483647);
const game = z.object({ id: gameId, title: z.string(), coverUrl: z.string().optional() });
export type Game = z.infer<typeof game>;
const language = z.enum(languages);
const id = z.uuid();
const secret = z.string().regex(/^[a-f0-9]{64}$/);
const kind = z.enum(['lost', 'found']);
const story = plain(500);
const details = z.object({
  nickname: plain(32),
  language,
  story,
  clue: story,
  context: plain(72),
});
export const card = details.extend({
  game: game.nullable(),
  community: z.boolean(),
});
export type Card = z.infer<typeof card>;
const row = z.object({
  id,
  card,
  open: z.boolean(),
  published_at: z.string(),
  counts: z.record(z.string(), z.number()).default({}),
  mine: z.array(z.enum(reactions)).default([]),
});
export type Row = z.infer<typeof row>;
export const review = z.object({
  id,
  pending: card.nullable(),
  published: card.nullable(),
  hidden: z.boolean(),
  reported: z.boolean(),
  version: z.number(),
  reason: z.enum(reasons).nullable(),
});
export type Review = z.infer<typeof review>;
export const owner = review.extend({ suggestions: z.array(game) });
export const response = z.object({
  rows: z.array(row).default([]),
  queue: z.array(review).default([]),
  post: owner.optional(),
  enabled: z.boolean().default(false),
});
export type Result = z.infer<typeof response>;
export const request = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('list'),
    kind,
    language: language.optional(),
    gameId: gameId.optional(),
    before: z.object({ date: z.iso.datetime({ offset: true }), id }).optional(),
  }),
  z.object({ action: z.literal('read'), id }),
  z.object({ action: z.literal('submit'), id, secret, details, gameId: gameId.nullable() }),
  z.object({ action: z.literal('manage'), id, secret: secret.optional() }),
  z.object({ action: z.literal('delete'), id }),
  z.object({ action: z.literal('resolve'), id, gameId, story }),
  z.object({ action: z.literal('suggest'), id, gameId }),
  z.object({ action: z.literal('react'), id, reaction: z.enum(reactions), selected: z.boolean() }),
  z.object({ action: z.literal('report'), id }),
  z.object({ action: z.literal('queue') }),
  z.object({
    action: z.literal('decide'),
    id,
    version: z.int().positive(),
    decision: z.enum(decisions),
    reason: z.enum(reasons).optional(),
  }),
]);
export type RequestData = z.infer<typeof request>;
