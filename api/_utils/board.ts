import { createHash } from 'node:crypto';
import { z } from 'zod';
import {
  card,
  owner,
  response,
  type Game,
  type RequestData,
  type Result,
} from '../../src/models/community.js';

export type Query = (sql: string, params: unknown[]) => Promise<unknown[]>;
export interface BoardContext {
  query: Query;
  lookup: (id: number) => Promise<Game>;
  moderator: string | undefined;
  ownerHash: string;
  visitor: string;
  enabled: boolean;
}
export const digest = (value: string): string => createHash('sha256').update(value).digest('hex');
export class BoardError extends Error {
  readonly status: number;
  constructor(status: number) {
    super('Board request failed');
    this.status = status;
  }
}

type Action<T extends RequestData['action']> = Extract<RequestData, { action: T }>;
const changed = (rows: unknown[]): void => {
  if (!rows.length) throw new BoardError(409);
};

const filters = (input: Action<'list' | 'read'>) => {
  if (input.action === 'read') return [input.id, null, null, null, null, null];
  return [
    null,
    input.kind,
    input.language ?? null,
    input.gameId ?? null,
    input.before?.date ?? null,
    input.before?.id ?? null,
  ];
};

const feed = async (ctx: BoardContext, input: Action<'list' | 'read'>) => {
  const items = await ctx.query(
    `
    select p.id, p.card, p.open,
      to_char(p.published_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as published_at,
      coalesce((select jsonb_object_agg(reaction,total) from
        (select reaction,count(*) total from board_reactions where post_id=p.id group by reaction) r),'{}') counts,
      array(select reaction from board_reactions where post_id=p.id and visitor=$1) mine
    from board_public p
    where ($2::uuid is null or p.id=$2)
      and ($3::text is null or (card->>'game' is null) = ($3='lost'))
      and ($4::text is null or card->>'language'=$4)
      and ($5::text is null or card->'game'->>'id'=$5)
      and ($6::timestamptz is null or (published_at,id)<($6::timestamptz,$7::uuid))
    order by p.published_at desc, p.id desc limit 12`,
    [ctx.visitor, ...filters(input)],
  );
  return { rows: items };
};

const submit = async (ctx: BoardContext, input: Action<'submit'>) => {
  const { details, gameId, id, secret } = input;
  if (gameId === null ? !details.clue || details.story : !details.story) throw new BoardError(400);
  const game = gameId === null ? null : await ctx.lookup(gameId);
  const pending = card.parse({ ...details, game, community: false });
  changed(
    await ctx.query(
      `
    insert into board_posts (id,owner_hash,pending) values ($1,$2,$3)
    on conflict (id) do update set id=excluded.id where board_posts.owner_hash=excluded.owner_hash
    returning id`,
      [id, digest(digest(secret)), JSON.stringify(pending)],
    ),
  );
};

const fields = 'id,pending,published,hidden,reported_at is not null as reported,version,reason';
const manage = async (ctx: BoardContext, id: string) => {
  const rows = await ctx.query(
    `
    select ${fields}, coalesce((select jsonb_agg(game order by game_id) from board_suggestions where post_id=p.id),'[]') suggestions
    from board_posts p where id=$1 and owner_hash=$2`,
    [id, ctx.ownerHash],
  );
  if (!rows.length) throw new BoardError(404);
  return { post: owner.parse(rows[0]) };
};

const resolve = async (ctx: BoardContext, input: Action<'resolve'>) => {
  const { id, story, gameId } = input;
  const { post } = await manage(ctx, id);
  if (!post.published || post.published.game || post.hidden || post.pending) throw new BoardError(409);
  const game = post.suggestions.find((item) => item.id === gameId);
  const pending = card.parse({
    ...post.published,
    story,
    game: game ?? (await ctx.lookup(gameId)),
    community: game !== undefined,
  });
  changed(
    await ctx.query(
      `
    update board_posts set pending=$3, version=version+1, reason=null, submitted_at=now()
    where id=$1 and owner_hash=$2 and not hidden and published is not null
      and published->>'game' is null and pending is null and version=$4 returning id`,
      [id, ctx.ownerHash, JSON.stringify(pending), post.version],
    ),
  );
};

const suggest = async (ctx: BoardContext, input: Action<'suggest'>) => {
  const game = await ctx.lookup(input.gameId);
  changed(
    await ctx.query(
      `
    insert into board_suggestions (post_id,game_id,game)
    select id,$2,$3 from board_public where id=$1 and open and card->>'game' is null
    on conflict do nothing returning game_id`,
      [input.id, game.id, JSON.stringify(game)],
    ),
  );
};

const react = async (ctx: BoardContext, input: Action<'react'>) => {
  const sql = input.selected
    ? 'insert into board_reactions select id,$2,$3 from board_public where id=$1 on conflict do nothing'
    : 'delete from board_reactions where post_id=$1 and visitor=$2 and reaction=$3';
  await ctx.query(sql, [input.id, ctx.visitor, input.reaction]);
};

const changes = {
  approve: 'published=pending,published_at=now(),pending=null,reason=null',
  reject: 'pending=null,reason=$5,submitted_at=now()',
  hide: 'hidden=true,reported_at=null',
  restore: 'hidden=false',
  dismiss: 'reported_at=null',
  remove: '',
};
const conditions = {
  approve: 'pending is not null and not hidden and reported_at is null',
  reject: 'pending is not null',
  hide: 'published is not null and not hidden',
  restore: 'hidden',
  dismiss: 'reported_at is not null',
  remove: 'hidden',
};

const moderate = async (ctx: BoardContext, input: Action<'queue' | 'decide'>) => {
  if (!ctx.moderator) throw new BoardError(403);
  if (input.action === 'queue') {
    const queue = await ctx.query(
      `select ${fields} from board_posts
      where pending is not null or reported_at is not null or hidden
      order by reported_at nulls last,hidden,submitted_at`,
      [],
    );
    return { queue };
  }
  const { id, version, decision, reason } = input;
  const params: unknown[] = [id, version, ctx.moderator, decision];
  if (decision === 'reject') {
    if (!reason) throw new BoardError(400);
    params.push(reason);
  }
  const update =
    decision === 'remove'
      ? 'delete from board_posts'
      : `update board_posts set ${changes[decision]},version=version+1`;
  changed(
    await ctx.query(
      `
    with updated as (${update} where id=$1 and version=$2 and ${conditions[decision]} returning id)
    insert into board_decisions (post_id,version,moderator,decision)
      select id,$2,$3,$4 from updated returning post_id`,
      params,
    ),
  );
  return {};
};

const write = async (
  ctx: BoardContext,
  input: Exclude<RequestData, Action<'list' | 'read' | 'queue' | 'decide' | 'manage'>>,
) => {
  switch (input.action) {
    case 'submit':
      return submit(ctx, input);
    case 'suggest':
      return suggest(ctx, input);
    case 'resolve':
      return resolve(ctx, input);
    case 'react':
      return react(ctx, input);
    case 'delete':
      changed(
        await ctx.query('delete from board_posts where id=$1 and owner_hash=$2 returning id', [
          input.id,
          ctx.ownerHash,
        ]),
      );
      break;
    case 'report':
      changed(
        await ctx.query(
          `update board_posts set reported_at=coalesce(reported_at,now()),
        version=version+case when reported_at is null then 1 else 0 end
        where id=$1 and published is not null and not hidden returning id`,
          [input.id],
        ),
      );
      break;
  }
};

export const board = async (ctx: BoardContext, input: RequestData): Promise<Result> => {
  if (input.action === 'read' || input.action === 'list') {
    return response.parse({ ...(await feed(ctx, input)), enabled: ctx.enabled });
  }
  if (input.action === 'manage') {
    return response.parse({ ...(await manage(ctx, input.id)), enabled: ctx.enabled });
  }
  if (input.action === 'queue' || input.action === 'decide') {
    return response.parse(await moderate(ctx, input));
  }
  if (!ctx.enabled && input.action !== 'delete' && input.action !== 'report') throw new BoardError(503);
  await write(ctx, input);
  return response.parse({});
};

const limits = {
  submit: 5,
  suggest: 25,
  report: 15,
  react: 100,
  resolve: 15,
  manage: 60,
  delete: 15,
  queue: 180,
  decide: 120,
};
export const limit = async (query: Query, ip: string, action: RequestData['action']): Promise<void> => {
  if (action === 'read' || action === 'list') return;
  const bucket = digest(`${ip}:${action}:${Math.floor(Date.now() / 3600000)}`);
  const rows = await query(
    `insert into board_limits values ($1,now()+interval '1 hour',1)
    on conflict (bucket) do update set hits=board_limits.hits+1 returning hits`,
    [bucket],
  );
  if (z.object({ hits: z.number() }).parse(rows[0]).hits > limits[action]) throw new BoardError(429);
};
