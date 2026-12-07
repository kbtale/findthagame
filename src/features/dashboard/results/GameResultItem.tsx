import type { MouseEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { GameResult } from '@/models/AppTypes';

interface GameResultItemProps {
  game: GameResult;
  onSelect: (event: MouseEvent<HTMLElement>) => void;
}

const GameBadges = ({ game }: { game: GameResult }): ReactNode => {
  const { t } = useTranslation();
  return (
    <>
      {game.rating !== undefined && game.rating > 0 && (
        <Badge>
          <Star className="w-3 h-3 fill-current" />
          {(game.rating / 10).toFixed(1)}
        </Badge>
      )}
      <Badge variant="neutral">
        {t('results.match')}: {game.matchScore.toFixed(3)}
      </Badge>
    </>
  );
};

export const GameResultCard = ({ game, onSelect }: GameResultItemProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div
      onClick={onSelect}
      className="group relative aspect-[264/374] bg-white border-2 border-border rounded-base shadow-shadow flex flex-col justify-between overflow-visible hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all cursor-pointer"
    >
      <div className="absolute -top-2 -left-2 z-10 flex gap-1">
        <GameBadges game={game} />
      </div>

      <div className="w-full h-full bg-secondary-background flex items-center justify-center overflow-hidden rounded-base">
        {game.coverUrl !== undefined ? (
          <img src={game.coverUrl} alt={game.title} className="w-full h-full object-cover" />
        ) : (
          <span className="font-heading opacity-20">{t('results.noImage')}</span>
        )}
      </div>

      <div className="absolute bottom-0 w-full p-3 bg-background/90 border-t-2 border-border backdrop-blur-sm">
        <h4 className="font-heading text-sm truncate">{game.title}</h4>
        <span className="text-xs font-base opacity-70">{game.year ?? '-'}</span>
      </div>
    </div>
  );
};

export const GameResultRow = ({ game, onSelect }: GameResultItemProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div
      onClick={onSelect}
      className="group border-2 border-border rounded-base bg-white shadow-shadow hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all cursor-pointer p-3 flex items-center gap-4"
    >
      <div className="h-16 w-12 shrink-0 rounded-base bg-secondary-background overflow-hidden flex items-center justify-center">
        {game.coverUrl !== undefined ? (
          <img src={game.coverUrl} alt={game.title} className="h-full w-full object-cover" />
        ) : (
          <span className="text-[10px] font-heading opacity-20">{t('results.noImage')}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="font-heading text-sm truncate">{game.title}</h4>
        <span className="text-xs font-base opacity-70">{game.year ?? '-'}</span>
      </div>
      <div className="flex gap-1 flex-wrap justify-end">
        <GameBadges game={game} />
      </div>
    </div>
  );
};
