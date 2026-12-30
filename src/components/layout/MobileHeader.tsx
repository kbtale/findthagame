import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookmarkCheck,
  Dice5,
  Heart,
  Info,
  RotateCcwClock,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { GithubIcon } from '@/components/GithubIcon';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { BoardLink } from '@/features/community/Board';

interface MobileToolbarActionsProps {
  onOpenRecentSearches: () => void;
  onOpenSavedSearches?: (() => void) | undefined;
  onOpenFavorites?: (() => void) | undefined;
  onRandomize?: (() => void) | undefined;
}

const MobileToolbarActions = ({
  onOpenRecentSearches,
  onOpenSavedSearches,
  onOpenFavorites,
  onRandomize,
}: MobileToolbarActionsProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-1.5 shrink-0 max-[350px]:gap-1">
      <LanguageSwitcher buttonClassName="h-8 w-8 shrink-0" />
      <Button
        variant="neutral"
        size="icon"
        className="h-8 w-8 shrink-0"
        onClick={onOpenRecentSearches}
        title={t('dashboard.recentInquiries')}
      >
        <RotateCcwClock className="w-4 h-4" />
      </Button>
      {onOpenSavedSearches !== undefined && (
        <Button
          variant="neutral"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onOpenSavedSearches}
          title={t('savedSearches.title')}
        >
          <BookmarkCheck className="w-4 h-4" />
        </Button>
      )}
      {onOpenFavorites !== undefined && (
        <Button
          variant="neutral"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onOpenFavorites}
          title={t('favorites.title')}
        >
          <Heart className="w-4 h-4" />
        </Button>
      )}
      {onRandomize !== undefined && (
        <Button
          variant="neutral"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onRandomize}
          title={t('dashboard.randomSearch')}
        >
          <Dice5 className="w-4 h-4" />
        </Button>
      )}
      <Button
        variant="neutral"
        size="icon"
        className="h-8 w-8 shrink-0"
        aria-label="GitHub"
        onClick={() => window.open('https://github.com/kbtale/findthagame', '_blank')}
      >
        <GithubIcon className="w-4 h-4" />
      </Button>
    </div>
  );
};

interface MobileHeaderProps {
  brandHeader?: ReactNode;
  mobileSearch?: ReactNode;
  sidebar?: ReactNode;
  isMobileOpen: boolean;
  onMobileToggle?: (() => void) | undefined;
  onOpenAbout: () => void;
  onOpenRecentSearches: () => void;
  onOpenSavedSearches?: (() => void) | undefined;
  onOpenFavorites?: (() => void) | undefined;
  onRandomize?: (() => void) | undefined;
}

export const MobileHeader = ({
  brandHeader,
  mobileSearch,
  sidebar,
  isMobileOpen,
  onMobileToggle,
  onOpenAbout,
  onOpenRecentSearches,
  onOpenSavedSearches,
  onOpenFavorites,
  onRandomize,
}: MobileHeaderProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <header className="lg:hidden z-50 bg-background border-b-2 border-border flex flex-col relative shadow-sm">
      <div className="px-3 py-2.5 bg-main border-b-2 border-border flex items-center justify-between gap-2 max-[350px]:px-2 max-[350px]:gap-1">
        <div className="flex items-center gap-2 min-w-0 max-[350px]:gap-1">
          <div className="h-9 min-w-0">{brandHeader}</div>
          <Button
            variant="neutral"
            size="icon"
            onClick={onOpenAbout}
            title={t('dashboard.about')}
            className="h-8 w-8 shrink-0"
          >
            <Info className="w-4 h-4" />
          </Button>
        </div>

        <MobileToolbarActions
          onOpenRecentSearches={onOpenRecentSearches}
          onOpenSavedSearches={onOpenSavedSearches}
          onOpenFavorites={onOpenFavorites}
          onRandomize={onRandomize}
        />
      </div>

      <div className="p-3.5 flex flex-wrap items-center gap-3 bg-background z-20 relative">
        <div className="flex-1 min-w-32">{mobileSearch}</div>
        {onMobileToggle !== undefined && (
          <Button
            variant="neutral"
            size="icon"
            onClick={onMobileToggle}
            aria-label={t('filters.activeFilters')}
            aria-expanded={isMobileOpen}
            className="shrink-0"
          >
            {isMobileOpen ? <X /> : <SlidersHorizontal />}
          </Button>
        )}
        <BoardLink compact />
      </div>

      <div
        inert={!isMobileOpen}
        className={cn(
          'overflow-hidden transition-[max-height] duration-500 ease-in-out w-full border-border bg-background absolute top-full left-0 z-10',
          isMobileOpen ? 'max-h-[85vh] border-b-2 shadow-shadow' : 'max-h-0 border-none',
        )}
      >
        <div className="p-6 overflow-y-auto max-h-[75vh]">{sidebar}</div>
      </div>
    </header>
  );
};
