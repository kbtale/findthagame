import { useCallback, useState } from 'react';
import { readStorageJson, writeStorageJson } from '@/lib/storage';
import type { FilterState } from '@/models/AppTypes';

const STORAGE_KEY = 'findthagame_recent_searches';
const MAX_SEARCHES = 10;

export interface RecentSearch {
  id: string;
  filters: FilterState;
  timestamp: number;
  resultCount: number;
  isBookmarked?: boolean | undefined;
}

const isRecentSearchArray = (value: unknown): value is RecentSearch[] =>
  Array.isArray(value) &&
  value.every(
    (entry) =>
      typeof entry === 'object' &&
      entry !== null &&
      'id' in entry &&
      'filters' in entry &&
      'timestamp' in entry,
  );

const areFiltersEqual = (a: FilterState, b: FilterState): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const loadSearches = (): RecentSearch[] =>
  readStorageJson(STORAGE_KEY, isRecentSearchArray, []);

const saveSearches = (searches: readonly RecentSearch[]): void => {
  writeStorageJson(STORAGE_KEY, searches);
};

export interface UseRecentSearchesResult {
  searches: RecentSearch[];
  bookmarkedSearches: RecentSearch[];
  addSearch: (filters: FilterState, resultCount: number) => void;
  removeSearch: (id: string) => void;
  clearAll: () => void;
  toggleBookmark: (id: string) => void;
  isBookmarked: (id: string) => boolean;
}

export const useRecentSearches = (): UseRecentSearchesResult => {
  const [searches, setSearches] = useState<RecentSearch[]>(loadSearches);

  const addSearch = useCallback((filters: FilterState, resultCount: number) => {
    setSearches((prev) => {
      const deduplicated = prev.filter((item) => !areFiltersEqual(item.filters, filters));
      const newSearch: RecentSearch = {
        id: Date.now().toString(),
        filters,
        timestamp: Date.now(),
        resultCount,
      };
      const updated = [newSearch, ...deduplicated].slice(0, MAX_SEARCHES);
      saveSearches(updated);
      return updated;
    });
  }, []);

  const removeSearch = useCallback((id: string) => {
    setSearches((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      saveSearches(updated);
      return updated;
    });
  }, []);

  const clearAll = useCallback(() => {
    setSearches((prev) => {
      const bookmarked = prev.filter((item) => Boolean(item.isBookmarked));
      saveSearches(bookmarked);
      return bookmarked;
    });
  }, []);

  const toggleBookmark = useCallback((id: string) => {
    setSearches((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, isBookmarked: !item.isBookmarked } : item,
      );
      saveSearches(updated);
      return updated;
    });
  }, []);

  const isBookmarked = useCallback(
    (id: string) => searches.some((item) => item.id === id && Boolean(item.isBookmarked)),
    [searches],
  );

  const bookmarkedSearches = searches.filter((item) => Boolean(item.isBookmarked));

  return {
    searches,
    bookmarkedSearches,
    addSearch,
    removeSearch,
    clearAll,
    toggleBookmark,
    isBookmarked,
  };
};
