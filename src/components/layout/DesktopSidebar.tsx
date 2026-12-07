import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Bookmark, Coffee, Dice5, Heart, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface DesktopSidebarProps {
  brandHeader?: ReactNode;
  searchBar?: ReactNode;
  sidebar?: ReactNode;
  isCollapsed: boolean;
  onLogoClick: () => void;
  onOpenFavorites?: (() => void) | undefined;
  onOpenSavedSearches?: (() => void) | undefined;
  onRandomize?: (() => void) | undefined;
  onOpenAbout: () => void;
}

const BrandBadge = ({
  brandHeader,
  onLogoClick,
}: {
  brandHeader: ReactNode;
  onLogoClick: () => void;
}): ReactNode => {
  const { t } = useTranslation();

  return (
    <div
      className="h-18 px-4 flex items-center justify-center border-2 border-border bg-main shadow-shadow rounded-base cursor-pointer relative"
      onClick={onLogoClick}
    >
      {brandHeader}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <a
              href="https://ko-fi.com/U7U11S2E9Q"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('about.supportButton')}
              onClick={(event) => event.stopPropagation()}
              className="absolute -bottom-3 -right-3 z-20 flex items-center justify-center w-8 h-8 rounded-full bg-[var(--chart-3)] text-white border-2 border-border shadow-shadow hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all cursor-pointer"
            >
              <Coffee className="w-4 h-4" />
            </a>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t('about.supportButton')}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
};

export const DesktopSidebar = ({
  brandHeader,
  searchBar,
  sidebar,
  isCollapsed,
  onLogoClick,
  onOpenFavorites,
  onOpenSavedSearches,
  onRandomize,
  onOpenAbout,
}: DesktopSidebarProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col h-full bg-main relative z-20 transition-all duration-300 p-4 pr-0 mr-[3cm] border-r-6 border-black',
        isCollapsed ? 'w-0 opacity-0 p-0 overflow-hidden' : 'w-full opacity-100 overflow-visible',
      )}
    >
      <div className="flex items-center gap-2 ml-[12px] mb-[-33px] z-10 relative">
        {brandHeader !== undefined && (
          <BrandBadge brandHeader={brandHeader} onLogoClick={onLogoClick} />
        )}

        <Button
          variant="neutral"
          size="icon"
          className="bg-main"
          onClick={onOpenFavorites}
          title={t('favorites.title')}
        >
          <Heart className="w-5 h-5" fill="currentColor" />
        </Button>
        <Button
          variant="neutral"
          size="icon"
          className="bg-main"
          onClick={onOpenSavedSearches}
          title={t('savedSearches.title')}
        >
          <Bookmark className="w-5 h-5" fill="currentColor" />
        </Button>
        <Button
          variant="neutral"
          size="icon"
          className="bg-main"
          onClick={onRandomize}
          title={t('dashboard.randomizeFilters')}
        >
          <Dice5 className="w-5 h-5" />
        </Button>
        <Button
          variant="neutral"
          size="icon"
          className="bg-main"
          onClick={onOpenAbout}
          title={t('dashboard.about')}
        >
          <Info className="w-5 h-5" />
        </Button>
      </div>

      <div className="border-2 border-border bg-background shadow-shadow overflow-y-auto mr-[-18px] rounded-base">
        <div className="p-6 pt-8 space-y-6 mt-[12px]">
          {searchBar}
          {sidebar}
        </div>
      </div>
    </aside>
  );
};
