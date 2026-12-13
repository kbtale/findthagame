import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { GameResult } from '@/models/AppTypes';

const PEEK_START_DELAY_MS = 550;
const PEEK_CYCLE_MS = 2200;
const MAX_PEEK_SHOTS = 5;

interface GameResultItemProps {
  game: GameResult;
  onSelect: (event: MouseEvent<HTMLElement>) => void;
}

const preloadImage = (url: string): Promise<boolean> =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });

const useHoverScreenshotPeek = (screenshots: readonly string[]) => {
  const peekShots = useMemo(() => screenshots.slice(0, MAX_PEEK_SHOTS), [screenshots]);
  const [isHovered, setHovered] = useState(false);
  const [displayedIndex, setDisplayedIndex] = useState<number | null>(null);
  const totalShots = peekShots.length;

  useEffect(() => {
    if (!isHovered || totalShots === 0) {
      return;
    }

    let cancelled = false;
    const nextIndex = displayedIndex === null ? 0 : (displayedIndex + 1) % totalShots;
    const delayMs = displayedIndex === null ? PEEK_START_DELAY_MS : PEEK_CYCLE_MS;
    const nextUrl = peekShots[nextIndex];

    if (nextUrl === undefined || (displayedIndex !== null && totalShots <= 1)) {
      return;
    }

    const loadPromise = preloadImage(nextUrl);
    const timer = setTimeout(() => {
      void loadPromise.then((loaded) => {
        if (!cancelled && loaded) {
          setDisplayedIndex(nextIndex);
        }
      });
    }, delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isHovered, displayedIndex, totalShots, peekShots]);

  const activeUrl =
    isHovered && displayedIndex !== null ? peekShots[displayedIndex] : undefined;

  return {
    displayedIndex: isHovered ? displayedIndex : null,
    dotCount: totalShots,
    activeUrl,
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => {
      setHovered(false);
      setDisplayedIndex(null);
    },
  };
};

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

const PeekDots = ({
  activeIndex,
  count,
}: {
  activeIndex: number | null;
  count: number;
}): ReactNode => {
  if (activeIndex === null || count <= 1) {
    return null;
  }

  return (
    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
      {Array.from({ length: count }, (_, idx) => (
        <span
          key={idx}
          className={
            idx === activeIndex
              ? 'w-2 h-2 rounded-full bg-main border border-border'
              : 'w-1.5 h-1.5 rounded-full bg-foreground/30'
          }
        />
      ))}
    </div>
  );
};

export const GameResultCard = ({ game, onSelect }: GameResultItemProps): ReactNode => {
  const { t } = useTranslation();
  const peek = useHoverScreenshotPeek(game.screenshots);
  const displayUrl = peek.activeUrl ?? game.coverUrl;

  return (
    <div
      onClick={onSelect}
      onMouseEnter={peek.onMouseEnter}
      onMouseLeave={peek.onMouseLeave}
      className="group relative aspect-[264/374] bg-white border-2 border-border rounded-base shadow-shadow flex flex-col justify-between overflow-visible hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all cursor-pointer"
    >
      <div className="absolute -top-2 -left-2 z-10 flex gap-1">
        <GameBadges game={game} />
      </div>

      <div className="w-full h-full bg-secondary-background flex items-center justify-center overflow-hidden rounded-base">
        {displayUrl !== undefined ? (
          <img src={displayUrl} alt={game.title} className="w-full h-full object-cover" />
        ) : (
          <span className="font-heading opacity-20">{t('results.noImage')}</span>
        )}
      </div>

      <div className="absolute bottom-0 w-full p-3 bg-background/90 border-t-2 border-border backdrop-blur-sm">
        <h4 className="font-heading text-sm truncate">{game.title}</h4>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <span className="text-xs font-base opacity-70">{game.year ?? '-'}</span>
          <PeekDots activeIndex={peek.displayedIndex} count={peek.dotCount} />
        </div>
      </div>
    </div>
  );
};

export const GameScreenshotCard = ({ game, onSelect }: GameResultItemProps): ReactNode => {
  const { t } = useTranslation();
  const [shotIndex, setShotIndex] = useState(0);
  const totalShots = game.screenshots.length;
  const currentShot = totalShots > 0 ? game.screenshots[shotIndex % totalShots] : undefined;
  const imageUrl = currentShot ?? game.coverUrl;

  const stepShot = (event: MouseEvent<HTMLButtonElement>, delta: number) => {
    event.stopPropagation();
    if (totalShots <= 1) return;
    setShotIndex((prev) => (prev + delta + totalShots) % totalShots);
  };

  return (
    <div
      onClick={onSelect}
      className="group relative bg-white border-2 border-border rounded-base shadow-shadow flex flex-col overflow-visible hover:shadow-[2px_2px_0px_0px_var(--border)] transition-shadow cursor-pointer"
    >
      <div className="absolute -top-2 -left-2 z-10 flex gap-1">
        <GameBadges game={game} />
      </div>

      <div className="relative aspect-video w-full bg-secondary-background flex items-center justify-center overflow-hidden rounded-t-[3px]">
        {imageUrl !== undefined ? (
          <img src={imageUrl} alt={game.title} className="w-full h-full object-cover" />
        ) : (
          <span className="font-heading opacity-20">{t('results.noImage')}</span>
        )}

        {totalShots === 0 && (
          <span className="absolute bottom-2 right-2 px-2 py-0.5 text-[10px] font-heading uppercase bg-background/90 border border-border rounded-base">
            {t('results.noScreenshots')}
          </span>
        )}

        {totalShots > 1 && (
          <>
            <button
              type="button"
              aria-label={t('results.prevScreenshot')}
              onClick={(event) => stepShot(event, -1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-base bg-background/95 text-foreground border-2 border-border hover:bg-main hover:text-main-foreground transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label={t('results.nextScreenshot')}
              onClick={(event) => stepShot(event, 1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-base bg-background/95 text-foreground border-2 border-border hover:bg-main hover:text-main-foreground transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="absolute bottom-2 right-2 px-1.5 py-0.5 text-[11px] font-heading bg-black/80 text-white rounded-base">
              {(shotIndex % totalShots) + 1}/{totalShots}
            </span>
          </>
        )}
      </div>

      <div className="p-3 bg-background border-t-2 border-border rounded-b-[3px] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-heading text-sm truncate">{game.title}</h4>
          <span className="text-xs font-base opacity-70">{game.year ?? '-'}</span>
        </div>
        {game.platforms.length > 0 && (
          <span className="text-[11px] font-base opacity-70 truncate max-w-[45%]">
            {game.platforms.slice(0, 2).join(', ')}
          </span>
        )}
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
