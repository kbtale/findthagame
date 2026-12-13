import { useMemo, type MouseEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SearchLoading } from '@/components/SearchLoading';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  GameResultCard,
  GameResultRow,
  GameScreenshotCard,
} from '@/features/dashboard/results/GameResultItem';
import { ResultsPagination } from '@/features/dashboard/results/ResultsPagination';
import { ResultsToolbar } from '@/features/dashboard/results/ResultsToolbar';
import { WelcomeState } from '@/features/dashboard/results/WelcomeState';
import { sortGameResults, type ResultsViewMode, type SortOption } from '@/lib/sortGames';
import type { GameResult } from '@/models/AppTypes';
import type { FiltersResponse, SearchFilters } from '@/models/SearchFilters';
import type { ClickOrigin } from '@/store/slices/resultsSlice';

const ITEMS_PER_PAGE = 20;

interface ResultsGridProps {
  results?: readonly GameResult[];
  isLoading?: boolean;
  hasSearched?: boolean;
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

export const ResultsGrid = ({
  results = [],
  isLoading = false,
  hasSearched = false,
  currentPage = 1,
  onPageChange,
  onSelectGame,
  viewMode = 'card',
  onViewModeChange,
  sortBy = 'relevance',
  onSortByChange,
  describeHandler,
  onSearchFilters,
}: ResultsGridProps): ReactNode => {
  const { t } = useTranslation();
  const sortedResults = useMemo(() => sortGameResults(results, sortBy), [results, sortBy]);
  const totalPages = Math.ceil(sortedResults.length / ITEMS_PER_PAGE);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));

  const handleCardClick = (event: MouseEvent<HTMLElement>, index: number) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onSelectGame?.(index, {
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
    });
  };

  const handlePageChange = (page: number) => {
    onPageChange?.(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isLoading) return <SearchLoading />;
  if (results.length === 0) {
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
  }

  const pageOffset = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedResults = sortedResults.slice(pageOffset, pageOffset + ITEMS_PER_PAGE);

  return (
    <TooltipProvider>
      <div className="flex flex-col gap-6 pb-20">
        <ResultsToolbar
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
          sortBy={sortBy}
          onSortByChange={onSortByChange}
          describeHandler={describeHandler}
          onSearchFilters={onSearchFilters}
        />
        <ResultsItemsList
          items={paginatedResults}
          pageOffset={pageOffset}
          viewMode={viewMode}
          onCardClick={handleCardClick}
        />
        <ResultsPagination
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </div>
    </TooltipProvider>
  );
};
