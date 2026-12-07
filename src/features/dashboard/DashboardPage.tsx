import { useEffect, useState, type ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { searchGames } from '@/api/client';
import { FavoritesDialog } from '@/components/FavoritesDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SavedSearchesDialog } from '@/components/SavedSearchesDialog';
import {
  BrandHeader,
  DesktopSearchBar,
  MobileSearchBar,
} from '@/features/dashboard/DashboardSearchBars';
import { FilterPanel } from '@/features/dashboard/filterPanel';
import { GameDetail } from '@/features/dashboard/GameDetail';
import { ResultsGrid } from '@/features/dashboard/ResultsGrid';
import { useFavorites } from '@/hooks/useFavorites';
import { useRecentSearches, type RecentSearch } from '@/hooks/useRecentSearches';
import {
  parseSortOption,
  parseViewMode,
  type ResultsViewMode,
  type SortOption,
} from '@/lib/sortGames';
import { readStorageString, writeStorageString } from '@/lib/storage';
import type { FilterState, GameResult } from '@/models/AppTypes';
import { resetFilters, setAllFilters } from '@/store/slices/detectiveSlice';
import {
  clearSelection,
  selectExternalGame,
  selectGame,
  selectNext,
  selectPrevious,
  selectSelectedGame,
  selectSelectedResultIndex,
  setError,
  setLoading,
  setResults,
  type ClickOrigin,
} from '@/store/slices/resultsSlice';
import type { RootState } from '@/store/store';
import { generateRandomFilters } from '@/utils/randomFilters';

type DetailTransition = 'entering' | 'steady' | 'exiting';

const detailAnimationClass = (transition: DetailTransition): string => {
  switch (transition) {
    case 'exiting':
      return 'animate-slide-out-right';
    case 'entering':
      return 'animate-slide-in-right';
    case 'steady':
      return '';
  }
};

const usePersistedPreferences = () => {
  const [resultsViewMode, setResultsViewMode] = useState<ResultsViewMode>(() =>
    parseViewMode(readStorageString('resultsViewMode')),
  );
  const [sortBy, setSortBy] = useState<SortOption>(() =>
    parseSortOption(readStorageString('sortBy')),
  );

  useEffect(() => {
    writeStorageString('resultsViewMode', resultsViewMode);
  }, [resultsViewMode]);

  useEffect(() => {
    writeStorageString('sortBy', sortBy);
  }, [sortBy]);

  return { resultsViewMode, setResultsViewMode, sortBy, setSortBy };
};

const useDashboardController = () => {
  const dispatch = useDispatch();
  const resultsState = useSelector((state: RootState) => state.results);
  const filters = useSelector((state: RootState) => state.detective);
  const recent = useRecentSearches();
  const favoritesApi = useFavorites();
  const prefs = usePersistedPreferences();

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [isMobileOpen, setMobileOpen] = useState(false);
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [detailTransition, setDetailTransition] = useState<DetailTransition>('entering');
  const [isFavoritesOpen, setFavoritesOpen] = useState(false);
  const [isSavedSearchesOpen, setSavedSearchesOpen] = useState(false);

  const executeSearch = async (targetFilters: FilterState, recordHistory: boolean) => {
    setMobileOpen(false);
    setPage(1);
    dispatch(setLoading());
    try {
      const data = await searchGames(targetFilters);
      dispatch(setResults(data));
      if (recordHistory) recent.addSearch(targetFilters, data.length);
      document.getElementById('results-area')?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      dispatch(setError(err instanceof Error ? err.message : 'Search failed'));
    }
  };

  return {
    dispatch,
    resultsState,
    filters,
    recent,
    favoritesApi,
    prefs,
    searchTerm,
    setSearchTerm,
    page,
    setPage,
    isMobileOpen,
    setMobileOpen,
    isSidebarCollapsed,
    setSidebarCollapsed,
    detailTransition,
    isFavoritesOpen,
    setFavoritesOpen,
    isSavedSearchesOpen,
    setSavedSearchesOpen,
    handleSearch: (currentFilters: FilterState) => {
      void executeSearch({ ...currentFilters, search: searchTerm }, true);
    },
    handleSelectRecentSearch: (search: RecentSearch) => {
      setSearchTerm(search.filters.search);
      dispatch(setAllFilters(search.filters));
      void executeSearch(search.filters, false);
    },
    handleRandomize: () => {
      const randomFilters = generateRandomFilters();
      dispatch(setAllFilters(randomFilters));
      void executeSearch(randomFilters, true);
    },
    handleSelectGame: (index: number, origin: ClickOrigin) => {
      dispatch(selectGame({ index, origin }));
      document.getElementById('results-area')?.scrollTo({ top: 0, behavior: 'smooth' });
      if (detailTransition === 'entering') {
        setTimeout(() => setDetailTransition('steady'), 350);
      }
    },
    handleBack: () => {
      setDetailTransition('exiting');
      setTimeout(() => {
        dispatch(clearSelection());
        setDetailTransition('entering');
      }, 300);
    },
    handleSelectFavorite: (game: GameResult) => {
      dispatch(selectExternalGame({ game, origin: { x: 0, y: 0, width: 0, height: 0 } }));
      setFavoritesOpen(false);
    },
  };
};

const DashboardMainContent = ({
  ctrl,
}: {
  ctrl: ReturnType<typeof useDashboardController>;
}): ReactNode => {
  const selectedGame = selectSelectedGame(ctrl.resultsState);
  const selectedIndex = selectSelectedResultIndex(ctrl.resultsState);
  const isLoading = ctrl.resultsState.request.status === 'loading';
  const hasPrev = selectedIndex !== null && selectedIndex > 0;
  const hasNext = selectedIndex !== null && selectedIndex < ctrl.resultsState.items.length - 1;

  if (selectedGame !== null) {
    return (
      <div key="game-detail" className={detailAnimationClass(ctrl.detailTransition)}>
        <GameDetail
          game={selectedGame}
          onBack={ctrl.handleBack}
          onPrev={() => ctrl.dispatch(selectPrevious())}
          onNext={() => ctrl.dispatch(selectNext())}
          hasPrev={hasPrev}
          hasNext={hasNext}
          isFavorite={ctrl.favoritesApi.isFavorite(selectedGame.id)}
          onToggleFavorite={() => ctrl.favoritesApi.toggleFavorite(selectedGame)}
        />
      </div>
    );
  }

  return (
    <ResultsGrid
      results={ctrl.resultsState.items}
      isLoading={isLoading}
      hasSearched={ctrl.resultsState.request.status === 'success'}
      currentPage={ctrl.page}
      onPageChange={ctrl.setPage}
      onSelectGame={ctrl.handleSelectGame}
      viewMode={ctrl.prefs.resultsViewMode}
      onViewModeChange={ctrl.prefs.setResultsViewMode}
      sortBy={ctrl.prefs.sortBy}
      onSortByChange={ctrl.prefs.setSortBy}
    />
  );
};

export const DashboardPage = (): ReactNode => {
  const ctrl = useDashboardController();
  const isLoading = ctrl.resultsState.request.status === 'loading';

  return (
    <>
      <DashboardLayout
        brandHeader={<BrandHeader />}
        searchBar={
          <DesktopSearchBar
            searchTerm={ctrl.searchTerm}
            onSearchTermChange={ctrl.setSearchTerm}
            onSubmit={() => ctrl.handleSearch(ctrl.filters)}
          />
        }
        mobileSearch={
          <MobileSearchBar
            searchTerm={ctrl.searchTerm}
            onSearchTermChange={ctrl.setSearchTerm}
            onSubmit={() => ctrl.handleSearch(ctrl.filters)}
            onFocus={() => ctrl.setMobileOpen(true)}
          />
        }
        sidebar={
          <FilterPanel
            onSearch={ctrl.handleSearch}
            isLoading={isLoading}
            searchTerm={ctrl.searchTerm}
            onClearAll={() => {
              ctrl.setSearchTerm('');
              ctrl.dispatch(resetFilters());
            }}
          />
        }
        main={<DashboardMainContent ctrl={ctrl} />}
        isMobileOpen={ctrl.isMobileOpen}
        onMobileToggle={() => ctrl.setMobileOpen((prev) => !prev)}
        isSidebarCollapsed={ctrl.isSidebarCollapsed}
        onSidebarToggle={() => ctrl.setSidebarCollapsed((prev) => !prev)}
        isLoading={isLoading}
        resultsCount={ctrl.resultsState.items.length}
        recentSearches={ctrl.recent.searches}
        onSelectSearch={ctrl.handleSelectRecentSearch}
        onDeleteSearch={ctrl.recent.removeSearch}
        onClearHistory={ctrl.recent.clearAll}
        onToggleBookmark={ctrl.recent.toggleBookmark}
        onRandomize={ctrl.handleRandomize}
        onOpenFavorites={() => ctrl.setFavoritesOpen(true)}
        onOpenSavedSearches={() => ctrl.setSavedSearchesOpen(true)}
      />

      <FavoritesDialog
        open={ctrl.isFavoritesOpen}
        onOpenChange={ctrl.setFavoritesOpen}
        favorites={ctrl.favoritesApi.favorites}
        onSelectGame={ctrl.handleSelectFavorite}
        onRemoveFavorite={ctrl.favoritesApi.removeFavorite}
      />
      <SavedSearchesDialog
        open={ctrl.isSavedSearchesOpen}
        onOpenChange={ctrl.setSavedSearchesOpen}
        bookmarkedSearches={ctrl.recent.bookmarkedSearches}
        onSelectSearch={ctrl.handleSelectRecentSearch}
        onUnbookmark={ctrl.recent.toggleBookmark}
      />
    </>
  );
};
