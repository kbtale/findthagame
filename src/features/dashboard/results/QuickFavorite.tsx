import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFavorites } from '@/hooks/useFavorites';
import { cn } from '@/lib/utils';
import type { GameResult } from '@/models/AppTypes';

export const QuickFavorite = ({
  game,
  className,
}: {
  game: GameResult;
  className?: string;
}): ReactNode => {
  const { t } = useTranslation();
  const { isFavorite, toggleFavorite } = useFavorites();
  const saved = isFavorite(game.id);
  const label = t(saved ? 'favorites.removeTitle' : 'favorites.addTitle');
  const bonus = useRef<HTMLSpanElement>(null);

  return (
    <Button
      type="button"
      size="icon"
      variant="neutral"
      aria-label={`${label}, ${game.title}`}
      title={label}
      onClick={(event) => {
        event.stopPropagation();
        toggleFavorite(game);
        if (saved || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        bonus.current?.animate(
          [
            { opacity: 0, transform: 'translateY(-40%) scale(.6)' },
            { opacity: 1, transform: 'translateY(-120%) scale(1.2)', offset: 0.3 },
            { opacity: 1, transform: 'translateY(-155%)', offset: 0.75 },
            { opacity: 0, transform: 'translateY(-195%)' },
          ],
          { duration: 700, easing: 'ease-out' },
        );
      }}
      className={cn(
        'relative size-9 shrink-0 shadow-[2px_2px_0_var(--border)] hover:translate-x-0 hover:translate-y-0 hover:bg-pink-100 hover:text-black motion-reduce:transition-none',
        saved && 'bg-pink-300 text-black hover:bg-pink-200',
        className,
      )}
    >
      <Heart fill={saved ? 'currentColor' : 'none'} strokeWidth={2.5} />
      <span
        aria-hidden="true"
        ref={bonus}
        className="pointer-events-none absolute rounded-base border-2 border-black bg-pink-300 px-1 font-heading text-black opacity-0"
      >
        +1
      </span>
    </Button>
  );
};
