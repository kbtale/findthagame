import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Brain, Copy, Flag, Gamepad2, Laugh, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { reactions, type Game, type Result, type Row } from '@/models/community';
import { CatConsole } from '@/features/dashboard/results/CatConsole';
import { copy, failure, publicUrl, send, useBoard, useTask } from './client';
import { GameName, Memory, Picker } from './Fields';
import { forgetSecret, linkSecret } from './privateLink';

const icons = { played: Gamepad2, laugh: Laugh, remember: Brain };
const Actions = ({
  row,
  enabled,
  refresh,
}: {
  row: Row;
  enabled: boolean;
  refresh: () => void;
}): ReactNode => {
  const { t } = useTranslation();
  const { busy, run } = useTask();
  const { id } = row;
  return (
    <div className="flex flex-wrap gap-3">
      {enabled &&
        row.card.game &&
        reactions.map((reaction) => {
          const Icon = icons[reaction];
          const selected = row.mine.includes(reaction);
          return (
            <Button
              key={reaction}
              variant={selected ? 'default' : 'neutral'}
              size="sm"
              aria-pressed={selected}
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await send({ action: 'react', id, reaction, selected: !selected });
                  refresh();
                })
              }
            >
              <Icon />
              {t(`board.${reaction}`)} {row.counts[reaction] ?? 0}
            </Button>
          );
        })}
      <Button size="sm" variant="neutral" onClick={() => run(() => copy(publicUrl(id)))}>
        <Copy />
        {t('board.copy')}
      </Button>
      <Button
        size="sm"
        variant="neutral"
        disabled={busy}
        onClick={() =>
          run(async () => {
            if (!window.confirm(t('board.report') + '?')) return;
            await send({ action: 'report', id });
            toast.success(t('board.sent'));
          })
        }
      >
        <Flag />
        {t('board.report')}
      </Button>
    </div>
  );
};

const Answer = ({
  id,
  suggestions,
  done,
}: {
  id: string;
  suggestions?: Game[];
  done?: () => void;
}): ReactNode => {
  const { t } = useTranslation();
  const [game, setGame] = useState<Game>();
  const [story, setStory] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, run } = useTask();
  if (sent) return <p role="status">{t('board.sent')}</p>;
  const confirm = () => {
    if (!game) return;
    run(async () => {
      await send(
        suggestions
          ? { action: 'resolve', id, gameId: game.id, story }
          : { action: 'suggest', id, gameId: game.id },
      );
      setSent(true);
      done?.();
    });
  };
  return (
    <div className="space-y-3 border-t-2 pt-4">
      <h2 className="text-xl font-heading">{t(suggestions ? 'board.answer' : 'board.suggest')}</h2>
      {!game &&
        suggestions?.map((item) => (
          <button
            key={item.id}
            className="cursor-pointer p-2 hover:bg-main"
            onClick={() => setGame(item)}
          >
            <GameName game={item} />
          </button>
        ))}
      {!game && <Picker onPick={setGame} />}
      {game && (
        <>
          <GameName game={game} />
          {suggestions && (
            <label>
              {t('board.follow')}
              <Textarea value={story} maxLength={500} onChange={(e) => setStory(e.target.value)} />
            </label>
          )}
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy} onClick={confirm}>
              {t(suggestions ? 'board.send' : 'board.suggest')}
            </Button>
            <Button variant="neutral" onClick={() => setGame(undefined)}>
              {t('gameDetail.back')}
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

const Manage = ({ id }: { id: string }): ReactNode => {
  const { t } = useTranslation();
  const [data, setData] = useState<Result>();
  const [deleted, setDeleted] = useState(false);
  const { busy, run } = useTask();
  const [attempt, setAttempt] = useState(0);
  const refresh = () => setAttempt((n) => n + 1);
  useEffect(() => {
    let active = true;
    void send({ action: 'manage', id, secret: linkSecret(id) })
      .then((result) => {
        if (active) {
          forgetSecret();
          setData(result);
        }
      })
      .catch(failure);
    return () => {
      active = false;
    };
  }, [id, attempt]);
  if (deleted) return <p>{t('board.deleted')}</p>;
  if (!data?.post) return <Button onClick={refresh}>{t('results.retrySearch')}</Button>;
  const post = data.post;
  return (
    <>
      <h1 className="text-2xl font-heading">{t('board.manage')}</h1>
      <p>
        {t(`board.${status(post)}`)} {post.reason && t(`board.${post.reason}`)}
      </p>
      {post.pending && <Memory card={post.pending} />}
      {post.published && <Memory card={post.published} />}
      {celebrate(post)}
      {data.enabled && canSolve(post) && (
        <Answer id={id} suggestions={post.suggestions} done={refresh} />
      )}
      <div className="flex flex-wrap gap-3">
        <Button onClick={refresh}>{t('board.refresh')}</Button>
        <Button
          disabled={busy}
          variant="neutral"
          onClick={() =>
            run(async () => {
              if (!window.confirm(t('board.delete') + '?')) return;
              await send({ action: 'delete', id });
              setDeleted(true);
            })
          }
        >
          <Trash2 />
          {t('board.delete')}
        </Button>
      </div>
    </>
  );
};

type Owned = NonNullable<Result['post']>;
const celebrate = (post: Owned) => post.pending?.game && <CatConsole />;
const canSolve = (p: Owned) => p.published?.game === null && !p.hidden && !p.pending;
const status = (p: Owned) => {
  if (p.hidden) return 'hidden';
  if (p.pending) return 'pending';
  if (p.reason) return 'rejected';
  return 'published';
};

const Public = ({ id }: { id: string }): ReactNode => {
  const { t } = useTranslation();
  const { result, refresh } = useBoard({ action: 'read', id });
  if (result === undefined) return <progress />;
  const row = result?.rows[0];
  if (!result || !row) return <p>{t(result ? 'board.missing' : 'board.unavailable')}</p>;
  return (
    <>
      <h1 className="text-xl font-heading">{t(row.card.game ? 'board.found' : 'board.lost')}</h1>
      <Memory card={row.card} />
      <Actions row={row} enabled={result.enabled} refresh={refresh} />
      {row.open && !row.card.game && result.enabled && <Answer id={id} />}
    </>
  );
};

export const Post = ({ id, manage }: { id: string; manage: boolean }): ReactNode => {
  const { t } = useTranslation();
  return (
    <section className="mx-auto max-w-2xl space-y-5 pb-10">
      <Link to="/community" className="font-heading underline">
        {t('board.title')}
      </Link>
      <article
        key={id}
        className="mt-5 space-y-5 rounded-base border-2 bg-secondary-background p-4 shadow-shadow sm:p-7"
      >
        {manage ? <Manage id={id} /> : <Public id={id} />}
      </article>
    </section>
  );
};
