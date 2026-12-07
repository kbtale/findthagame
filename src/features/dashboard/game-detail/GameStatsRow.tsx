import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { GameResult } from '@/models/AppTypes';
import { cn } from '@/lib/utils';

interface GameStatsRowProps {
  game: GameResult;
  className?: string;
}

export const GameStatsRow = ({ game, className }: GameStatsRowProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div className={cn('grid grid-cols-3 gap-4 text-sm', className)}>
      <div>
        <span className="font-heading uppercase text-xs opacity-60">{t('gameDetail.rating')}</span>
        <p className="font-heading text-main text-lg">
          {game.rating !== undefined ? `${game.rating}%` : '-'}
        </p>
      </div>
      <div>
        <span className="font-heading uppercase text-xs opacity-60">{t('results.status')}</span>
        <p className="font-base">
          {game.status !== undefined
            ? t(`gameStatus.${game.status}`, { defaultValue: `Status ${game.status}` })
            : '-'}
        </p>
      </div>
      <div>
        <span className="font-heading uppercase text-xs opacity-60">{t('results.category')}</span>
        <p className="font-base">
          {t(`gameCategory.${game.category}`, { defaultValue: `Category ${game.category}` })}
        </p>
      </div>
    </div>
  );
};
