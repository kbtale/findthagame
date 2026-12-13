import { type MouseEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw } from 'lucide-react';
import { SearchLoading } from '@/components/SearchLoading';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  GameResultCard,
  GameResultRow,
  GameScreenshotCard,
} from '@/features/dashboard/results/GameResultItem';
import { ResultsPagination } from '@/features/dashboard/results/ResultsPagination';
import { ResultsToolbar } from '@/features/dashboard/results/ResultsToolbar';
import { WelcomeState } from '@/features/dashboard/results/WelcomeState';
import type { ResultsViewMode, SortOption } from '@/lib/sortGames';
import type { GameResult } from '@/models/AppTypes';
import type { FiltersResponse, SearchFilters } from '@/models/SearchFilters';
import type { ClickOrigin } from '@/store/slices/resultsSlice';

const ITEMS_PER_PAGE = 20;

interface ResultsGridProps {
  results?: readonly GameResult[];
  isLoading?: boolean;
  hasSearched?: boolean;
  error?: string | null;
  onRetry?: (() => void) | undefined;
  currentPage?: number;
  onPageChange?: (page: number) => void;
  onSelectGame?: (index: number, origin: ClickOrigin) => void;
  viewMode?: ResultsViewMode;
  onViewModeChange?: (mode: ResultsViewMode) => void;
  sortBy?: SortOption;
  onSortByChange?: (sortBy: SortOption) => void;
  describeHandler?: ((result: FiltersResponse) => void) | null;
  onSearchFilters?: ((filters: SearchFilters, search: string) => void) | undefined;
}

const VIEW_CONTAINER_CLASSES: Record<ResultsViewMode, string> = {
  card: 'grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6',
  screenshots: 'grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-6',
  list: 'flex flex-col gap-3',
};

const renderResultItem = (
  viewMode: ResultsViewMode,
  game: GameResult,
  onSelect: (event: MouseEvent<HTMLElement>) => void,
): ReactNode => {
  switch (viewMode) {
    case 'card':
      return <GameResultCard key={game.id} game={game} onSelect={onSelect} />;
    case 'screenshots':
      return <GameScreenshotCard key={game.id} game={game} onSelect={onSelect} />;
    case 'list':
      return <GameResultRow key={game.id} game={game} onSelect={onSelect} />;
  }
};

const ResultsItemsList = ({
  items,
  pageOffset,
  viewMode,
  onCardClick,
}: {
  items: readonly GameResult[];
  pageOffset: number;
  viewMode: ResultsViewMode;
  onCardClick: (event: MouseEvent<HTMLElement>, index: number) => void;
}): ReactNode => (
  <div className={VIEW_CONTAINER_CLASSES[viewMode]}>
    {items.map((game, index) =>
      renderResultItem(viewMode, game, (event) => onCardClick(event, pageOffset + index)),
    )}
  </div>
);

const SearchErrorState = ({
  error,
  onRetry,
}: {
  error: string;
  onRetry?: (() => void) | undefined;
}): ReactNode => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
      <div className="max-w-lg space-y-4 bg-background border-2 border-border rounded-base shadow-shadow p-6">
        <h2 className="text-2xl font-heading text-destructive">{t('results.searchErrorTitle')}</h2>
        <p className="text-sm font-base opacity-80">{error}</p>
        {onRetry !== undefined && (
          <Button onClick={onRetry} className="gap-2">
            <RotateCcw className="w-4 h-4" />
            {t('results.retrySearch')}
          </Button>
        )}
      </div>
    </div>
  );
};

const EmptyResultsState = ({
  hasSearched,
  describeHandler,
  onSearchFilters,
}: {
  hasSearched: boolean;
  describeHandler?: ((result: FiltersResponse) => void) | null | undefined;
  onSearchFilters?: ((filters: SearchFilters, search: string) => void) | undefined;
}): ReactNode => {
  const { t } = useTranslation();
  if (!hasSearched) {
    return <WelcomeState describeHandler={describeHandler} onSearchFilters={onSearchFilters} />;
  }
  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
      <div className="max-w-lg space-y-4">
        <h2 className="text-2xl font-heading">{t('results.noResultsTitle')}</h2>
        <p className="text-sm font-base opacity-60">{t('results.noResultsDescription')}</p>
      </div>
    </div>
  );
};

const renderGridContent = (props: {
  results: readonly GameResult[];
  safePage: number;
  totalPages: number;
  viewMode: ResultsViewMode;
  sortBy: SortOption;
  onViewModeChange?: ((mode: ResultsViewMode) => void) | undefined;
  onSortByChange?: ((sortBy: SortOption) => void) | undefined;
  onCardClick: (event: MouseEvent<HTMLElement>, index: number) => void;
  onPageChange: (page: number) => void;
  describeHandler?: ((result: FiltersResponse) => void) | null | undefined;
  onSearchFilters?: ((filters: SearchFilters, search: string) => void) | undefined;
}): ReactNode => {
  const pageOffset = (props.safePage - 1) * ITEMS_PER_PAGE;
  const paginatedResults = props.results.slice(pageOffset, pageOffset + ITEMS_PER_PAGE);

  return (
    <TooltipProvider>
      <div className="flex flex-col gap-6 pb-20">
        <ResultsToolbar
          viewMode={props.viewMode}
          onViewModeChange={props.onViewModeChange}
          sortBy={props.sortBy}
          onSortByChange={props.onSortByChange}
          describeHandler={props.describeHandler}
          onSearchFilters={props.onSearchFilters}
        />
        <ResultsItemsList
          items={paginatedResults}
          pageOffset={pageOffset}
          viewMode={props.viewMode}
          onCardClick={props.onCardClick}
        />
        <ResultsPagination
          currentPage={props.safePage}
          totalPages={props.totalPages}
          onPageChange={props.onPageChange}
        />
      </div>
    </TooltipProvider>
  );
};

export const ResultsGrid = (props: ResultsGridProps): ReactNode => {
  const results = props.results ?? [];
  const totalPages = Math.ceil(results.length / ITEMS_PER_PAGE);
  const safePage = Math.min(props.currentPage ?? 1, Math.max(1, totalPages));

  const handleCardClick = (event: MouseEvent<HTMLElement>, index: number) => {
    const rect = event.currentTarget.getBoundingClientRect();
    props.onSelectGame?.(index, {
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
    });
  };

  const handlePageChange = (page: number) => {
    props.onPageChange?.(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (props.isLoading) return <SearchLoading />;
  if (props.error) return <SearchErrorState error={props.error} onRetry={props.onRetry} />;
  if (results.length === 0) {
    return (
      <EmptyResultsState
        hasSearched={props.hasSearched ?? false}
        describeHandler={props.describeHandler}
        onSearchFilters={props.onSearchFilters}
      />
    );
  }

  return renderGridContent({
    results,
    safePage,
    totalPages,
    viewMode: props.viewMode ?? 'card',
    sortBy: props.sortBy ?? 'relevance',
    onViewModeChange: props.onViewModeChange,
    onSortByChange: props.onSortByChange,
    onCardClick: handleCardClick,
    onPageChange: handlePageChange,
    describeHandler: props.describeHandler,
    onSearchFilters: props.onSearchFilters,
  });
};
