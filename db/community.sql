begin;

create table board_posts (
  id uuid primary key,
  owner_hash text not null unique,
  published jsonb,
  pending jsonb,
  reason text,
  hidden boolean not null default false,
  reported_at timestamptz,
  submitted_at timestamptz not null default now(),
  published_at timestamptz,
  version integer not null default 1,
  check (published is not null or pending is not null or reason is not null)
);

create index board_feed on board_posts (published_at desc, id desc)
  where published is not null and not hidden;
create index board_queue on board_posts (submitted_at) where pending is not null;

create view board_public as
  select id, published as card, published_at, pending is null as open
  from board_posts where published is not null and not hidden;

create table board_suggestions (
  post_id uuid references board_posts on delete cascade,
  game_id integer not null,
  game jsonb not null,
  primary key (post_id, game_id)
);

create table board_reactions (
  post_id uuid references board_posts on delete cascade,
  visitor text not null,
  reaction text not null check (reaction in ('played','laugh','remember')),
  primary key (post_id, visitor, reaction)
);

create table board_decisions (
  post_id uuid not null,
  version integer not null,
  moderator text not null,
  decision text not null,
  decided_at timestamptz not null default now(),
  primary key (post_id, version)
);

create table board_limits (
  bucket text primary key,
  expires timestamptz not null,
  hits integer not null
);
create index board_expiry on board_limits (expires);

create function board_cleanup() returns void language plpgsql as $$
begin
  delete from board_limits where expires < now();
  delete from board_posts where published is null and pending is null and submitted_at < now() - interval '30 days';
  delete from board_decisions where decided_at < now() - interval '90 days';
end;
$$;

commit;
