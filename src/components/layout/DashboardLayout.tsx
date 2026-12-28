import { useEffect, useState, type ReactNode } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { PanelLeft, PanelLeftClose, RotateCcwClock } from 'lucide-react';
import { AboutDialog } from '@/components/AboutDialog';
import { GithubIcon } from '@/components/GithubIcon';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { DashboardFooter } from '@/components/layout/DashboardFooter';
import { DesktopSidebar } from '@/components/layout/DesktopSidebar';
import { useEasterEggCat } from '@/components/layout/EasterEggCat';
import { MobileHeader } from '@/components/layout/MobileHeader';
import { RecentSearchesDialog } from '@/components/layout/RecentSearchesDialog';
import { useTopProgress } from '@/components/layout/useTopProgress';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { RecentSearch } from '@/hooks/useRecentSearches';
import { cn } from '@/lib/utils';
import { BoardLink } from '@/features/community/Board';

interface DashboardLayoutProps {
  brandHeader?: ReactNode;
  searchBar?: ReactNode;
  sidebar?: ReactNode;
  main?: ReactNode;
  mobileSearch?: ReactNode;
  isMobileOpen?: boolean;
  onMobileToggle?: () => void;
  isSidebarCollapsed?: boolean;
  onSidebarToggle?: () => void;
  isLoading?: boolean;
  resultsCount?: number;
  recentSearches?: readonly RecentSearch[];
  onSelectSearch?: (search: RecentSearch) => void;
  onDeleteSearch?: (id: string) => void;
  onClearHistory?: () => void;
  onToggleBookmark?: (id: string) => void;
  onRandomize?: () => void;
  onOpenFavorites?: () => void;
  onOpenSavedSearches?: () => void;
  isGameDetail?: boolean;
}

const useGithubStarCount = (): number | null => {
  const [starCount, setStarCount] = useState<number | null>(null);

  useEffect(() => {
    void fetch('https://api.github.com/repos/kbtale/findthagame')
      .then(async (response) => {
        if (!response.ok) return;
        const parsed: unknown = await response.json();
        if (
          typeof parsed === 'object' &&
          parsed !== null &&
          'stargazers_count' in parsed &&
          typeof parsed.stargazers_count === 'number'
        ) {
          setStarCount(parsed.stargazers_count);
        }
      })
      .catch(() => setStarCount(null));
  }, []);

  return starCount;
};

const resolveResultLabel = (isLoading: boolean, resultsCount: number, t: TFunction): string | null => {
  if (isLoading) return t('dashboard.waitingForResults');
  if (resultsCount > 0) return t('dashboard.gamesFound', { count: resultsCount });
  return null;
};

interface DesktopTopBarProps {
  brandHeader?: ReactNode;
  isSidebarCollapsed: boolean;
  onSidebarToggle?: (() => void) | undefined;
  resultLabel: string | null;
  starCount: number | null;
  onResultClick: () => void;
  onOpenRecentSearches: () => void;
}

const DesktopTopBar = ({
  brandHeader,
  isSidebarCollapsed,
  onSidebarToggle,
  resultLabel,
  starCount,
  onResultClick,
  onOpenRecentSearches,
}: DesktopTopBarProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div className="hidden lg:flex items-center justify-between mb-8">
      <div className="flex items-center">
        {onSidebarToggle !== undefined && (
          <Button variant="neutral" size="icon" onClick={onSidebarToggle} className="mr-4">
            {isSidebarCollapsed ? (
              <PanelLeft className="w-5 h-5" />
            ) : (
              <PanelLeftClose className="w-5 h-5" />
            )}
          </Button>
        )}
        <div
          className={cn(
            'h-16 transition-all duration-300',
            isSidebarCollapsed
              ? 'opacity-100 translate-x-0'
              : 'opacity-0 -translate-x-4 pointer-events-none',
          )}
        >
          {brandHeader}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <BoardLink/>
        <LanguageSwitcher />
        {resultLabel !== null && (
          <Button variant="neutral" onClick={onResultClick}>
            {resultLabel}
          </Button>
        )}
        <Button variant="neutral" onClick={onOpenRecentSearches}>
          <RotateCcwClock className="w-4 h-4 mr-2" />
          {t('dashboard.recentInquiries')}
        </Button>
        <Button
          variant="neutral"
          onClick={() => window.open('https://github.com/kbtale/findthagame', '_blank')}
        >
          <GithubIcon className="w-4 h-4" />
          {starCount !== null && starCount}
        </Button>
      </div>
    </div>
  );
};

const TopProgressOverlay = ({
  isGameDetail,
  isLoading,
  topProgress,
}: {
  isGameDetail: boolean;
  isLoading: boolean;
  topProgress: number;
}): ReactNode => {
  const isVisible = isGameDetail && (isLoading || (topProgress > 0 && topProgress <= 100));
  return (
    <div
      data-testid="search-progress-bar"
      className={cn(
        'absolute top-0 left-0 right-0 z-30 transition-opacity duration-300 pointer-events-none px-1 pt-1',
        isVisible ? 'opacity-100' : 'opacity-0',
      )}
    >
      <Progress
        value={topProgress}
        className="h-2 rounded-none border-t-0 border-x-0 border-b-2 border-border shadow-none"
      />
    </div>
  );
};

export const DashboardLayout = (props: DashboardLayoutProps): ReactNode => {
  const { t } = useTranslation();
  const [isRecentSearchesOpen, setRecentSearchesOpen] = useState(false);
  const [isAboutOpen, setAboutOpen] = useState(false);
  const isLoading = props.isLoading ?? false;
  const isSidebarCollapsed = props.isSidebarCollapsed ?? false;
  const topProgress = useTopProgress(isLoading);
  const starCount = useGithubStarCount();
  const { triggerCat, overlay: easterEggOverlay } = useEasterEggCat();
  const resultLabel = resolveResultLabel(isLoading, props.resultsCount ?? 0, t);

  return (
    <div
      className={cn(
        'min-h-screen w-full bg-background text-foreground font-base flex flex-col lg:grid overflow-hidden overflow-x-hidden transition-all duration-300',
        isSidebarCollapsed ? 'lg:grid-cols-[0px_1fr]' : 'lg:grid-cols-[390px_1fr]',
      )}
    >
      <DesktopSidebar
        brandHeader={props.brandHeader}
        searchBar={props.searchBar}
        sidebar={props.sidebar}
        isCollapsed={isSidebarCollapsed}
        onLogoClick={() => triggerCat('/cats/RandomCat.json')}
        onOpenFavorites={props.onOpenFavorites}
        onOpenSavedSearches={props.onOpenSavedSearches}
        onRandomize={props.onRandomize}
        onOpenAbout={() => setAboutOpen(true)}
      />

      <MobileHeader
        brandHeader={props.brandHeader}
        mobileSearch={props.mobileSearch}
        sidebar={props.sidebar}
        isMobileOpen={props.isMobileOpen ?? false}
        onMobileToggle={props.onMobileToggle}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenRecentSearches={() => setRecentSearchesOpen(true)}
        onOpenSavedSearches={props.onOpenSavedSearches}
        onOpenFavorites={props.onOpenFavorites}
        onRandomize={props.onRandomize}
      />

      <main className="flex flex-col min-h-full h-full overflow-hidden bg-background p-4 lg:p-8 relative z-10">
        <TopProgressOverlay
          isGameDetail={props.isGameDetail ?? false}
          isLoading={isLoading}
          topProgress={topProgress}
        />
        <DesktopTopBar
          brandHeader={props.brandHeader}
          isSidebarCollapsed={isSidebarCollapsed}
          onSidebarToggle={props.onSidebarToggle}
          resultLabel={resultLabel}
          starCount={starCount}
          onResultClick={() => triggerCat('/cats/RandomCat2.json')}
          onOpenRecentSearches={() => setRecentSearchesOpen(true)}
        />
        <div className="flex-1">{props.main}</div>
        <DashboardFooter />
      </main>

      <RecentSearchesDialog
        open={isRecentSearchesOpen}
        onOpenChange={setRecentSearchesOpen}
        recentSearches={props.recentSearches}
        onSelectSearch={props.onSelectSearch}
        onDeleteSearch={props.onDeleteSearch}
        onClearHistory={props.onClearHistory}
        onToggleBookmark={props.onToggleBookmark}
      />

      {easterEggOverlay}
      <AboutDialog open={isAboutOpen} onOpenChange={setAboutOpen} />
    </div>
  );
};
