import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from '@tanstack/react-router';
import { Gamepad2, Search, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { searchGames } from '@/api/client';
import { detectiveSlice } from '@/store/slices/detectiveSlice';
import { languages, type Card, type Game } from '@/models/community';
import { useTask } from './client';

export const Language = ({
  value,
  onChange,
  all = false,
}: {
  value: string;
  onChange: (s: string) => void;
  all?: boolean;
}): ReactNode => {
  const { t, i18n } = useTranslation();
  const labels = new Intl.DisplayNames([i18n.language], { type: 'language' });
  return (
    <select
      className="h-10 rounded-base border-2 bg-secondary-background px-2 text-sm"
      value={value}
      aria-label={t('board.language')}
      onChange={(e) => onChange(e.target.value)}
    >
      {all && <option value="">{t('board.all')}</option>}
      {languages.map((lang) => (
        <option key={lang} value={lang}>
          {labels.of(lang)}
        </option>
      ))}
    </select>
  );
};

export const GameName = ({ game }: { game: Game }): ReactNode => (
  <span className="flex min-w-0 items-center gap-3 font-heading text-start">
    {game.coverUrl ? (
      <img
        src={game.coverUrl}
        alt=""
        className="h-14 w-11 shrink-0 rounded-base border-2 object-cover"
      />
    ) : (
      <Gamepad2 />
    )}
    <span className="break-words">{game.title}</span>
  </span>
);

export const Picker = ({ onPick }: { onPick: (game: Game) => void }): ReactNode => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<Game[]>();
  const { run, busy } = useTask();
  return (
    <div className="space-y-2">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!query.trim()) return;
          run(async () => {
            const games = await searchGames({
              ...detectiveSlice.getInitialState(),
              search: query.trim(),
            });
            setMatches(games.slice(0, 12));
          });
        }}
      >
        <Input
          value={query}
          maxLength={100}
          required
          placeholder={t('board.game')}
          aria-label={t('board.game')}
          onChange={(e) => {
            setQuery(e.target.value);
            setMatches(undefined);
          }}
        />
        <Button size="icon" disabled={busy} aria-label={t('dashboard.searchPlaceholder')}>
          <Search />
        </Button>
      </form>
      {matches?.length === 0 && <p>{t('results.noResultsTitle')}</p>}
      <div className="max-h-52 overflow-y-auto">
        {matches?.map((game) => (
          <button
            type="button"
            key={game.id}
            className="block w-full cursor-pointer p-2 hover:bg-main focus:bg-main"
            onClick={() => onPick(game)}
          >
            <GameName game={game} />
          </button>
        ))}
      </div>
    </div>
  );
};

export const Memory = ({ card, compact }: { card: Card; compact?: boolean }): ReactNode => {
  const { t } = useTranslation();
  const { game, nickname, context, story, language, clue } = card;
  return (
    <div className="space-y-3 [overflow-wrap:anywhere]" lang={language}>
      {game && (
        <Link to="/game/$gameId" params={{ gameId: String(game.id) }} className="block hover:underline">
          <GameName game={game} />
        </Link>
      )}
      <p dir="auto" className={compact ? 'line-clamp-3' : 'whitespace-pre-wrap'}>
        {story || clue}
      </p>
      {Boolean(story && clue) && !compact && (
        <blockquote
          dir="auto"
          className="border-s-4 border-main ps-3 text-sm italic whitespace-pre-wrap"
        >
          {clue}
        </blockquote>
      )}
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <bdi>{nickname || t('board.anon')}</bdi>
        {context && <bdi>· {context}</bdi>}
        {card.community && (
          <span className="flex items-center gap-1">
            <Users size={15} />
            {t('board.solved')}
          </span>
        )}
      </p>
    </div>
  );
};
