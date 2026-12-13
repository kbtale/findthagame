import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Share2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GameBadgeGroup } from '@/features/dashboard/game-detail/GameBadgeGroup';
import { GameMediaExtras } from '@/features/dashboard/game-detail/GameMediaExtras';
import { GameStatsRow } from '@/features/dashboard/game-detail/GameStatsRow';
import { ScreenshotLightbox } from '@/features/dashboard/game-detail/ScreenshotLightbox';
import { formatMatchReason } from '@/lib/formatMatchReason';
import type { GameResult } from '@/models/AppTypes';

interface GameDetailCardProps {
  game: GameResult;
  displaySummary: string | undefined;
  displayStoryline: string | undefined;
  onShare: () => void;
  onLightboxOpenChange?: ((open: boolean) => void) | undefined;
}

const GameHeroSection = ({ game }: { game: GameResult }): ReactNode => {
  const { t } = useTranslation();

  return (
    <div className="flex gap-6">
      {game.coverUrl !== undefined && (
        <img
          src={game.coverUrl}
          alt={game.title}
          className="w-40 h-auto shrink-0 rounded-base border-2 border-border shadow-shadow"
        />
      )}

      <div className="flex-1 space-y-3">
        {game.alternativeNames.length > 0 && (
          <div className="text-sm font-base opacity-60 italic">
            {t('results.alsoKnownAs')}: {game.alternativeNames.join(', ')}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-sm font-base">
          <span className="font-heading text-lg">{game.firstReleaseDate ?? game.year ?? '-'}</span>
          {game.companies.length > 0 && (
            <>
              <span className="opacity-30">|</span>
              <span>{game.companies.join(', ')}</span>
            </>
          )}
        </div>

        <GameStatsRow game={game} className="hidden md:grid" />

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-block px-3 py-1 bg-main text-main-foreground rounded-base border-2 border-border">
            <span className="font-heading text-sm">
              {game.matchScore.toFixed(2)} {t('results.match')}
            </span>
          </div>
          {(game.matchReasons ?? []).map((reason, idx) => (
            <Badge key={`${reason.kind}-${idx}`} variant="neutral">
              {formatMatchReason(reason, t)}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
};

const GameTextSection = ({
  title,
  body,
}: {
  title: string;
  body: string | undefined;
}): ReactNode => {
  if (!body) return null;
  return (
    <div>
      <h3 className="font-heading text-sm uppercase mb-2">{title}</h3>
      <p className="text-sm font-base opacity-80">{body}</p>
    </div>
  );
};

const GameScreenshotsGrid = ({
  title,
  screenshots,
  onOpenIndex,
}: {
  title: string;
  screenshots: readonly string[];
  onOpenIndex: (index: number) => void;
}): ReactNode => {
  const { t } = useTranslation();
  if (screenshots.length === 0) return null;

  return (
    <div>
      <span className="font-heading uppercase text-xs opacity-60">
        {t('gameDetail.screenshots')}
      </span>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
        {screenshots.map((url, idx) => (
          <button
            key={url}
            type="button"
            aria-label={t('gameDetail.openScreenshot', { index: idx + 1 })}
            onClick={() => onOpenIndex(idx)}
            className="block w-full overflow-hidden rounded-base border-2 border-border shadow-shadow hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all cursor-pointer"
          >
            <img
              src={url}
              alt={`${title} screenshot ${idx + 1}`}
              className="w-full h-auto block"
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export const GameDetailCard = ({
  game,
  displaySummary,
  displayStoryline,
  onShare,
  onLightboxOpenChange,
}: GameDetailCardProps): ReactNode => {
  const { t } = useTranslation();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const handleChangeLightbox = (nextIndex: number | null) => {
    setLightboxIndex(nextIndex);
    onLightboxOpenChange?.(nextIndex !== null);
  };

  return (
    <>
      <div className="bg-background border-2 border-border rounded-base shadow-shadow">
        <div className="p-4 border-b-2 border-border bg-main text-main-foreground flex items-center justify-between gap-2">
          <h2 className="font-heading text-xl truncate">{game.title}</h2>
          <Button
            size="icon"
            onClick={onShare}
            className="bg-[var(--chart-3)] text-white hover:bg-[var(--chart-3)]/90 shrink-0"
            title={t('gameDetail.shareGame')}
          >
            <Share2 className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-6 space-y-6">
          <GameHeroSection game={game} />
          <GameStatsRow game={game} className="md:hidden" />

          <GameTextSection title={t('gameDetail.summary')} body={displaySummary} />
          <GameTextSection title={t('gameDetail.storyline')} body={displayStoryline} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GameBadgeGroup label={t('results.genres')} items={game.genres} namespace="genres" />
            <GameBadgeGroup label={t('results.themes')} items={game.themes} namespace="themes" />
            <GameBadgeGroup
              label={t('results.platforms')}
              items={game.platforms}
              namespace="platforms"
            />
            <GameBadgeGroup
              label={t('results.modes')}
              items={game.gameModes}
              namespace="gameModes"
            />
            <GameBadgeGroup
              label={t('results.perspective')}
              items={game.perspectives}
              namespace="perspectives"
            />
            <GameBadgeGroup label={t('gameDetail.keywords')} items={game.keywords} />
          </div>

          <GameScreenshotsGrid
            title={game.title}
            screenshots={game.screenshots}
            onOpenIndex={handleChangeLightbox}
          />
          <GameMediaExtras game={game} />
        </div>
      </div>

      <ScreenshotLightbox
        title={game.title}
        screenshots={game.screenshots}
        activeIndex={lightboxIndex}
        onChangeIndex={handleChangeLightbox}
      />
    </>
  );
};
