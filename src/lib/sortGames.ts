import type { GameResult } from '@/models/AppTypes';

export const SORT_OPTIONS = [
  'relevance',
  'nameAsc',
  'nameDesc',
  'newest',
  'oldest',
  'ratingDesc',
  'ratingAsc',
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number];

export const VIEW_MODES = ['card', 'list', 'screenshots'] as const;

export type ResultsViewMode = (typeof VIEW_MODES)[number];

export const isSortOption = (value: unknown): value is SortOption =>
  typeof value === 'string' && SORT_OPTIONS.some((option) => option === value);

export const parseSortOption = (value: unknown): SortOption =>
  isSortOption(value) ? value : 'relevance';

export const parseViewMode = (value: unknown): ResultsViewMode => {
  if (value === 'list' || value === 'screenshots') {
    return value;
  }
  return 'card';
};

const compareNumberThenTitle = (
  aVal: number,
  bVal: number,
  aTitle: string,
  bTitle: string,
): number => (aVal !== bVal ? aVal - bVal : aTitle.localeCompare(bTitle));

type GameComparator = (a: GameResult, b: GameResult) => number;

const COMPARATORS: Record<SortOption, GameComparator> = {
  relevance: (a, b) => b.matchScore - a.matchScore,
  nameAsc: (a, b) => a.title.localeCompare(b.title),
  nameDesc: (a, b) => b.title.localeCompare(a.title),
  newest: (a, b) => compareNumberThenTitle(b.year ?? 0, a.year ?? 0, a.title, b.title),
  oldest: (a, b) => compareNumberThenTitle(a.year ?? 9999, b.year ?? 9999, a.title, b.title),
  ratingDesc: (a, b) => compareNumberThenTitle(b.rating ?? -1, a.rating ?? -1, a.title, b.title),
  ratingAsc: (a, b) => compareNumberThenTitle(a.rating ?? 999, b.rating ?? 999, a.title, b.title),
};

export const sortGameResultsInPlace = (items: GameResult[], sortBy: SortOption): void => {
  items.sort(COMPARATORS[sortBy]);
};

export const sortGameResults = (items: readonly GameResult[], sortBy: SortOption): GameResult[] => {
  const copy = [...items];
  sortGameResultsInPlace(copy, sortBy);
  return copy;
};
