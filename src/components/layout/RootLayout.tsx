import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useNavigate, useRouterState } from '@tanstack/react-router';
import { toast } from 'sonner';
import { FavoritesDialog } from '@/components/FavoritesDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SavedSearchesDialog } from '@/components/SavedSearchesDialog';
import { Toaster } from '@/components/ui/sonner';
import { DescribeHandlerContext } from '@/contexts/DescribeHandlerContext';
import { RecentSearchesContext } from '@/contexts/RecentSearchesContext';
import {
  BrandHeader,
  DesktopSearchBar,
  MobileSearchBar,
} from '@/features/dashboard/DashboardSearchBars';
import { FilterPanel } from '@/features/dashboard/filterPanel';
import { useFavorites } from '@/hooks/useFavorites';
import { useRecentSearches, type RecentSearch } from '@/hooks/useRecentSearches';
import { isEditableTarget, isSearchFocusShortcut } from '@/lib/keyboardShortcuts';
import { resetLastSearchedUrlKey } from '@/lib/searchKey';
import { filterToSearchParams } from '@/lib/searchParams';
import type { FilterState, GameResult } from '@/models/AppTypes';
import type { FiltersResponse, SearchFilters } from '@/models/SearchFilters';
import { resetFilters, setAllFilters } from '@/store/slices/detectiveSlice';
import { clearSelection, selectExternalGame, setLoading } from '@/store/slices/resultsSlice';
import type { RootState } from '@/store/store';
import { generateRandomFilters } from '@/utils/randomFilters';

const TanStackRouterDevtools =
  process.env.NODE_ENV === 'production'
    ? () => null
    : lazy(async () => {
        const res = await import('@tanstack/router-devtools');
        return { default: res.TanStackRouterDevtools };
      });

const readUrlQuery = (search: unknown): string => {
  if (typeof search !== 'object' || search === null || !('q' in search)) {
    return '';
  }
  const qValue = (search as { q?: unknown }).q;
  return typeof qValue === 'string' ? qValue : '';
};

const mergeSearchFilters = (
  base: FilterState,
  incoming: SearchFilters,
  searchOverride?: string,
): FilterState => ({
  ...base,
  ...incoming,
  search: searchOverride ?? incoming.search ?? base.search,
});

const useRootActions = (
  filters: FilterState,
  searchTerm: string,
  setSearchTerm: (value: string) => void,
  setMobileOpen: (open: boolean) => void,
  setFavoritesOpen: (open: boolean) => void,
) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const navigateWithFilters = (nextFilters: FilterState) => {
    setMobileOpen(false);
    dispatch(clearSelection());
    dispatch(setLoading());
    resetLastSearchedUrlKey();
    void navigate({ to: '/', search: filterToSearchParams(nextFilters) });
  };

  return {
    handleSearch: (filtersState: FilterState) => {
      navigateWithFilters({ ...filtersState, search: searchTerm });
    },
    handleSelectRecentSearch: (search: RecentSearch) => {
      setSearchTerm(search.filters.search);
      dispatch(setAllFilters(search.filters));
      navigateWithFilters(search.filters);
    },
    handleRandomize: () => {
      const randomFilters = generateRandomFilters();
      setSearchTerm('');
      dispatch(setAllFilters(randomFilters));
      navigateWithFilters(randomFilters);
    },
    handleDescribed: (result: FiltersResponse) => {
      const filled = mergeSearchFilters(filters, result.filters, result.search || undefined);
      if (result.search) {
        setSearchTerm(result.search);
      }
      dispatch(setAllFilters(filled));
      toast(t('describe.filled'), { className: 'bg-white text-foreground' });
    },
    handleSearchFromDescription: (parsed: SearchFilters, search: string) => {
      const merged = mergeSearchFilters(filters, parsed, search);
      dispatch(setAllFilters(merged));
      navigateWithFilters(merged);
    },
    handleSelectFavorite: (game: GameResult) => {
      dispatch(selectExternalGame({ game, origin: { x: 0, y: 0, width: 0, height: 0 } }));
      setFavoritesOpen(false);
      void navigate({ to: '/game/$gameId', params: { gameId: game.id.toString() } });
    },
    handleClearAll: () => {
      setSearchTerm('');
      dispatch(resetFilters());
    },
  };
};

const RootOverlays = ({
  isFavoritesOpen,
  setFavoritesOpen,
  isSavedSearchesOpen,
  setSavedSearchesOpen,
  favorites,
  bookmarkedSearches,
  onSelectFavorite,
  onRemoveFavorite,
  onSelectRecentSearch,
  onUnbookmark,
}: {
  isFavoritesOpen: boolean;
  setFavoritesOpen: (open: boolean) => void;
  isSavedSearchesOpen: boolean;
  setSavedSearchesOpen: (open: boolean) => void;
  favorites: readonly GameResult[];
  bookmarkedSearches: readonly RecentSearch[];
  onSelectFavorite: (game: GameResult) => void;
  onRemoveFavorite: (gameId: number) => void;
  onSelectRecentSearch: (search: RecentSearch) => void;
  onUnbookmark: (id: string) => void;
}): ReactNode => (
  <>
    <FavoritesDialog
      open={isFavoritesOpen}
      onOpenChange={setFavoritesOpen}
      favorites={favorites}
      onSelectGame={onSelectFavorite}
      onRemoveFavorite={onRemoveFavorite}
    />
    <SavedSearchesDialog
      open={isSavedSearchesOpen}
      onOpenChange={setSavedSearchesOpen}
      bookmarkedSearches={bookmarkedSearches}
      onSelectSearch={onSelectRecentSearch}
      onUnbookmark={onUnbookmark}
    />
    <Toaster />
    <Suspense fallback={null}>
      <TanStackRouterDevtools position="bottom-right" />
    </Suspense>
  </>
);

const focusVisibleSearchInput = (): void => {
  const candidates = document.querySelectorAll<HTMLInputElement>('input[data-search-input]');
  for (const input of candidates) {
    if (input.offsetParent !== null) {
      input.focus();
      input.select();
      return;
    }
  }
};

const useSearchFocusShortcut = (
  isSidebarCollapsed: boolean,
  setSidebarCollapsed: (collapsed: boolean) => void,
): void => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target) || !isSearchFocusShortcut(event)) return;
      event.preventDefault();
      if (isSidebarCollapsed && window.innerWidth >= 1024) {
        setSidebarCollapsed(false);
        setTimeout(focusVisibleSearchInput, 150);
        return;
      }
      focusVisibleSearchInput();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarCollapsed, setSidebarCollapsed]);
};

export const RootLayout = (): ReactNode => {
  const routerState = useRouterState();
  const results = useSelector((state: RootState) => state.results.items);
  const status = useSelector((state: RootState) => state.results.request.status);
  const filters = useSelector((state: RootState) => state.detective);

  const urlQ = readUrlQuery(routerState.location.search);
  const [searchDraft, setSearchDraft] = useState({ syncedUrlQ: urlQ, value: urlQ });
  const searchTerm = searchDraft.syncedUrlQ === urlQ ? searchDraft.value : urlQ;
  const setSearchTerm = (value: string) => setSearchDraft({ syncedUrlQ: urlQ, value });

  const [isMobileOpen, setMobileOpen] = useState(false);
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isFavoritesOpen, setFavoritesOpen] = useState(false);
  const [isSavedSearchesOpen, setSavedSearchesOpen] = useState(false);

  useSearchFocusShortcut(isSidebarCollapsed, setSidebarCollapsed);

  const recent = useRecentSearches();
  const { favorites, removeFavorite } = useFavorites();
  const actions = useRootActions(filters, searchTerm, setSearchTerm, setMobileOpen, setFavoritesOpen);
  const isLoading = status === 'loading';

  return (
    <>
      <DescribeHandlerContext.Provider
        value={{ describe: actions.handleDescribed, search: actions.handleSearchFromDescription }}
      >
        <RecentSearchesContext.Provider value={{ addSearch: recent.addSearch }}>
          <DashboardLayout
            brandHeader={<BrandHeader />}
            searchBar={
              <DesktopSearchBar
                searchTerm={searchTerm}
                onSearchTermChange={setSearchTerm}
                onSubmit={() => actions.handleSearch(filters)}
              />
            }
            mobileSearch={
              <MobileSearchBar
                searchTerm={searchTerm}
                onSearchTermChange={setSearchTerm}
                onSubmit={() => actions.handleSearch(filters)}
                onFocus={() => setMobileOpen(true)}
              />
            }
            sidebar={
              <FilterPanel
                onSearch={actions.handleSearch}
                isLoading={isLoading}
                searchTerm={searchTerm}
                onClearAll={actions.handleClearAll}
              />
            }
            main={<Outlet />}
            isGameDetail={routerState.location.pathname.startsWith('/game/')}
            isMobileOpen={isMobileOpen}
            onMobileToggle={() => setMobileOpen((prev) => !prev)}
            isSidebarCollapsed={isSidebarCollapsed}
            onSidebarToggle={() => setSidebarCollapsed((prev) => !prev)}
            isLoading={isLoading}
            resultsCount={results.length}
            recentSearches={recent.searches}
            onSelectSearch={actions.handleSelectRecentSearch}
            onDeleteSearch={recent.removeSearch}
            onClearHistory={recent.clearAll}
            onToggleBookmark={recent.toggleBookmark}
            onRandomize={actions.handleRandomize}
            onOpenFavorites={() => setFavoritesOpen(true)}
            onOpenSavedSearches={() => setSavedSearchesOpen(true)}
          />
        </RecentSearchesContext.Provider>
      </DescribeHandlerContext.Provider>

      <RootOverlays
        isFavoritesOpen={isFavoritesOpen}
        setFavoritesOpen={setFavoritesOpen}
        isSavedSearchesOpen={isSavedSearchesOpen}
        setSavedSearchesOpen={setSavedSearchesOpen}
        favorites={favorites}
        bookmarkedSearches={recent.bookmarkedSearches}
        onSelectFavorite={actions.handleSelectFavorite}
        onRemoveFavorite={removeFavorite}
        onSelectRecentSearch={actions.handleSelectRecentSearch}
        onUnbookmark={recent.toggleBookmark}
      />
    </>
  );
};
