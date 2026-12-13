import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { searchGames } from '@/api/client';
import { DescribeHandlerContext } from '@/contexts/DescribeHandlerContext';
import { RecentSearchesContext } from '@/contexts/RecentSearchesContext';
import { ActiveFilterChipsBar } from '@/features/dashboard/results/ActiveFilterChipsBar';
import { ResultsGrid } from '@/features/dashboard/ResultsGrid';
import {
  getLastSearchedUrlKey,
  resetLastSearchedUrlKey,
  setLastSearchedUrlKey,
} from '@/lib/searchKey';
import { filterToSearchParams, hasAnyFilter, searchParamsToFilter } from '@/lib/searchParams';
import { parseViewMode, type ResultsViewMode, type SortOption } from '@/lib/sortGames';
import { readStorageString, writeStorageString } from '@/lib/storage';
import type { FilterState } from '@/models/AppTypes';
import { resetFilters, setAllFilters } from '@/store/slices/detectiveSlice';
import {
  clearSelection,
  resetResults,
  selectGame,
  setCurrentPage,
  setError,
  setLoading,
  setResults,
  setSortBy,
  type ClickOrigin,
  type ResultsRequestState,
} from '@/store/slices/resultsSlice';
import type { RootState } from '@/store/store';

let savedScrollPosition = 0;

const toSearchRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const useUrlSearchSync = (
  rawSearch: Record<string, unknown>,
  status: ResultsRequestState['status'],
): void => {
  const dispatch = useDispatch();
  const recentSearchesCtx = useContext(RecentSearchesContext);
  const hasParams = hasAnyFilter(rawSearch);
  const searchKey = JSON.stringify(rawSearch);
  const latestRequestId = useRef(0);
  const addSearchRef = useRef(recentSearchesCtx?.addSearch);
  const statusRef = useRef(status);

  useEffect(() => {
    addSearchRef.current = recentSearchesCtx?.addSearch;
  }, [recentSearchesCtx]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    if (!hasParams) return;
    if (searchKey === getLastSearchedUrlKey() && statusRef.current === 'success') return;

    const filter = searchParamsToFilter(rawSearch);
    setLastSearchedUrlKey(searchKey);
    const requestId = ++latestRequestId.current;

    dispatch(setAllFilters(filter));
    dispatch(setLoading());

    void searchGames(filter)
      .then((data) => {
        if (requestId !== latestRequestId.current) return;
        dispatch(setResults(data));
        addSearchRef.current?.(filter, data.length);
        if (data.length > 0) {
          setTimeout(() => {
            document.getElementById('results-area')?.scrollIntoView({ behavior: 'smooth' });
          }, 50);
        }
      })
      .catch((err: unknown) => {
        if (requestId !== latestRequestId.current) return;
        dispatch(setError(err instanceof Error ? err.message : 'Search failed'));
      });
  }, [searchKey, hasParams, rawSearch, dispatch]);
};

const useChipActions = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const applyFilterChange = useCallback(
    (nextFilters: FilterState) => {
      const nextParams = filterToSearchParams(nextFilters);
      dispatch(setAllFilters(nextFilters));
      dispatch(clearSelection());
      resetLastSearchedUrlKey();
      if (hasAnyFilter(nextParams)) {
        dispatch(setLoading());
      } else {
        dispatch(resetResults());
      }
      void navigate({ to: '/', search: nextParams });
    },
    [dispatch, navigate],
  );

  const clearAllFilters = useCallback(() => {
    dispatch(resetFilters());
    dispatch(resetResults());
    resetLastSearchedUrlKey();
    void navigate({ to: '/', search: {} });
  }, [dispatch, navigate]);

  return { applyFilterChange, clearAllFilters };
};

export const SearchResultsPage = (): ReactNode => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const routerState = useRouterState();
  const describeHandlers = useContext(DescribeHandlerContext);

  const rawSearch = useMemo(
    () => toSearchRecord(routerState.location.search),
    [routerState.location.search],
  );
  const filters = useSelector((state: RootState) => state.detective);
  const results = useSelector((state: RootState) => state.results.items);
  const status = useSelector((state: RootState) => state.results.request.status);
  const currentPage = useSelector((state: RootState) => state.results.currentPage);
  const sortBy = useSelector((state: RootState) => state.results.sortBy);

  useUrlSearchSync(rawSearch, status);
  const { applyFilterChange, clearAllFilters } = useChipActions();

  const [resultsViewMode, setResultsViewModeState] = useState<ResultsViewMode>(() =>
    parseViewMode(readStorageString('resultsViewMode')),
  );
  const setResultsViewMode = (mode: ResultsViewMode) => {
    setResultsViewModeState(mode);
    writeStorageString('resultsViewMode', mode);
  };

  const containerRef = useRef<HTMLDivElement>(null);

  const handleSortByChange = useCallback((val: SortOption) => {
    dispatch(setSortBy(val));
  }, [dispatch]);

  const handleSelectGame = useCallback(
    (index: number, origin: ClickOrigin) => {
      const game = results[index];
      if (game !== undefined) {
        savedScrollPosition = containerRef.current?.scrollTop ?? 0;
        dispatch(selectGame({ index, origin }));
        void navigate({ to: '/game/$gameId', params: { gameId: game.id.toString() } });
      }
    },
    [dispatch, results, navigate],
  );

  const handlePageChange = useCallback((page: number) => {
    dispatch(setCurrentPage(page));
  }, [dispatch]);

  useLayoutEffect(() => {
    if (status === 'loading') {
      savedScrollPosition = 0;
      return;
    }
    const el = containerRef.current;
    if (el === null || results.length === 0 || savedScrollPosition <= 0) return;

    const target = savedScrollPosition;
    requestAnimationFrame(() => {
      el.scrollTop = target;
    });
  }, [results, status]);

  return (
    <div
      id="results-area"
      ref={containerRef}
      data-scroll-restoration-id="results-area"
      className="w-full h-full overflow-y-auto px-4 md:px-6 py-6"
    >
      <ActiveFilterChipsBar
        filters={filters}
        hasResults={results.length > 0 || status === 'success'}
        onChangeFilters={applyFilterChange}
        onClearAll={clearAllFilters}
      />
      <ResultsGrid
        results={results}
        isLoading={status === 'loading'}
        hasSearched={status === 'success'}
        currentPage={currentPage}
        onPageChange={handlePageChange}
        onSelectGame={handleSelectGame}
        viewMode={resultsViewMode}
        onViewModeChange={setResultsViewMode}
        sortBy={sortBy}
        onSortByChange={handleSortByChange}
        describeHandler={describeHandlers?.describe ?? null}
        onSearchFilters={describeHandlers?.search}
      />
    </div>
  );
};
