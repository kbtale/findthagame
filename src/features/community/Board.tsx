import { useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, NotepadText, SearchCheck, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { languages, type Game, type Result, type Row } from '@/models/community';
import { Composer } from './Composer';
import { Language, Memory } from './Fields';
import { useBoard } from './client';

type Kind = 'lost' | 'found';
export const BoardLink = ({ compact = false }: { compact?: boolean }): ReactNode => {
  const { t } = useTranslation();
  return (
    <Button asChild variant="neutral" size={compact ? 'icon' : 'sm'} className="shrink-0">
      <Link to="/community" title={t('board.title')}>
        <NotepadText />
        <span className={compact ? 'sr-only' : undefined}>{t('board.title')}</span>
      </Link>
    </Button>
  );
};

export const Snippets = ({ game, lost }: { game?: Game; lost?: boolean }): ReactNode => {
  const { t } = useTranslation();
  const { result } = useBoard({ action: 'list', kind: 'found', gameId: game?.id });
  if (!result) return null;
  const show = game ? result.rows.length > 0 : result.rows.length >= 3 && !lost;
  const canSubmit = result.enabled && Boolean(game ?? lost);
  return (
    <div className="mt-5 w-full space-y-3">
      {canSubmit && <Composer key={game?.id} found={Boolean(game)} game={game} />}
      {show && (
        <div className="space-y-2 text-start">
          <h3 className="font-heading">{t('board.recent')}</h3>
          {result.rows.slice(0, 3).map(({ card, id }) => (
            <Link
              to="/community/$postId"
              params={{ postId: id }}
              key={id}
              className="flex items-center gap-2 rounded-base border-2 bg-secondary-background p-2 text-sm hover:bg-main"
            >
              {card.game?.coverUrl && (
                <img alt="" src={card.game.coverUrl} className="h-10 w-8 object-cover" />
              )}
              <strong className="max-w-[38%] truncate">
                {game ? card.nickname || t('board.anon') : card.game?.title}
              </strong>
              <span dir="auto" className="flex-1 truncate">
                {card.story || card.clue}
              </span>
              <ArrowUpRight size={16} />
            </Link>
          ))}
          <BoardLink />
        </div>
      )}
    </div>
  );
};

const Tile = ({ row }: { row: Row }): ReactNode => {
  const { t, i18n } = useTranslation();
  return (
    <article className="flex flex-col justify-between gap-5 rounded-base border-2 bg-secondary-background p-4 shadow-shadow">
      <Memory card={row.card} compact />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed pt-3">
        <time className="text-xs" dateTime={row.published_at}>
          {new Date(row.published_at).toLocaleDateString(i18n.language)}
        </time>
        <Link
          className="inline-flex items-center gap-1 text-sm font-heading hover:underline"
          to="/community/$postId"
          params={{ postId: row.id }}
        >
          {t(row.card.game || !row.open ? 'board.read' : 'board.suggest')}
          <ArrowUpRight size={16} />
        </Link>
      </div>
    </article>
  );
};

const FeedState = ({
  kind,
  result,
  refresh,
}: {
  kind: Kind;
  result: Result | null | undefined;
  refresh: () => void;
}): ReactNode => {
  const { t } = useTranslation();
  if (result === null)
    return (
      <Button className="whitespace-normal h-auto" variant="neutral" onClick={refresh}>
        {t('board.unavailable')} {t('results.retrySearch')}
      </Button>
    );
  if (result === undefined) return <progress />;
  if (!result.enabled) return <p>{t('board.paused')}</p>;
  return <Composer found={kind === 'found'} />;
};

const Feed = ({ kind, language }: { kind: Kind; language: string }): ReactNode => {
  const { t } = useTranslation();
  const [earlier, setEarlier] = useState<Row[]>([]);
  const last = earlier.at(-1);
  const { result, refresh } = useBoard({
    action: 'list',
    kind,
    language: languages.find((l) => l === language),
    before: last ? { date: last.published_at, id: last.id } : undefined,
  });
  const rows = earlier.concat(result?.rows ?? []);
  return (
    <>
      <FeedState kind={kind} result={result} refresh={refresh} />
      <div className="grid gap-5 empty:hidden xl:grid-cols-2">
        {rows.map((row) => (
          <Tile key={row.id} row={row} />
        ))}
      </div>
      {result && rows.length === 0 && (
        <p className="rounded-base border-2 border-dashed p-8 text-center">
          {t(kind === 'lost' ? 'board.noLost' : 'board.noFound')}
        </p>
      )}
      {result?.rows.length === 12 && <Button onClick={() => setEarlier(rows)}>{t('board.more')}</Button>}
    </>
  );
};

export const Board = ({ kind }: { kind: Kind }): ReactNode => {
  const { t } = useTranslation();
  const [language, setLanguage] = useState('');
  return (
    <section className="mx-auto max-w-5xl space-y-5 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-base border-2 bg-[#cdc1ff] p-5 text-black shadow-shadow">
        <div className="max-w-lg">
          <h1 className="font-heading text-3xl sm:text-5xl">{t('board.title')}</h1>
          <p className="mt-2">{t('board.intro')}</p>
        </div>
        <img className="hidden w-36 -rotate-6 md:block" src="/img/handheld.svg" alt="" />
      </header>
      <nav className="flex flex-wrap items-center gap-3">
        {(['found', 'lost'] as const).map((tab) => (
          <Button key={tab} variant={kind === tab ? 'default' : 'neutral'} asChild>
            <Link to="/community" search={{ tab }}>
              {tab === 'found' ? <SearchCheck /> : <Search />}
              {t(`board.${tab}`)}
            </Link>
          </Button>
        ))}
        <Language value={language} onChange={setLanguage} all />
      </nav>
      <Feed key={kind + language} kind={kind} language={language} />
    </section>
  );
};
