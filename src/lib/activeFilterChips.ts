import type { TFunction } from 'i18next';
import {
  AGE_RATING_ORGANIZATIONS,
  AGE_RATING_VALUES,
  GAME_CATEGORIES,
  GAME_MODES,
  GAME_STATUSES,
  GENRES,
  PERSPECTIVES,
  PLATFORMS,
  THEMES,
} from '@/config/constants';
import type { FilterState } from '@/models/AppTypes';

export interface ActiveFilterChip {
  id: string;
  label: string;
  remove: (filter: FilterState) => FilterState;
}

const DEFAULT_YEAR_MIN = 1970;
const DEFAULT_YEAR_MAX = 2026;

const buildNameLookup = (items: readonly { id: number; name: string }[]): Map<number, string> =>
  new Map(items.map((item) => [item.id, item.name]));

const PLATFORM_NAMES = buildNameLookup(PLATFORMS);
const GENRE_NAMES = buildNameLookup(GENRES);
const THEME_NAMES = buildNameLookup(THEMES);
const MODE_NAMES = buildNameLookup(GAME_MODES);
const PERSPECTIVE_NAMES = buildNameLookup(PERSPECTIVES);
const CATEGORY_NAMES = buildNameLookup(GAME_CATEGORIES);
const STATUS_NAMES = buildNameLookup(GAME_STATUSES);
const ORG_NAMES = buildNameLookup(AGE_RATING_ORGANIZATIONS);
const RATING_VALUE_NAMES = buildNameLookup(AGE_RATING_VALUES);

const translatedName = (
  t: TFunction,
  namespace: string,
  id: number,
  lookup: Map<number, string>,
): string => t(`${namespace}.${id}`, lookup.get(id) ?? String(id));

const buildTextAndTimelineChips = (filter: FilterState, t: TFunction): ActiveFilterChip[] => {
  const chips: ActiveFilterChip[] = [];

  if (filter.search.trim().length > 0) {
    chips.push({
      id: 'search',
      label: `"${filter.search.trim()}"`,
      remove: (current) => ({ ...current, search: '' }),
    });
  }

  if (filter.developerName.trim().length > 0) {
    chips.push({
      id: 'developer',
      label: `${t('filters.developer')}: ${filter.developerName.trim()}`,
      remove: (current) => ({ ...current, developerName: '' }),
    });
  }

  if (filter.yearRange[0] !== DEFAULT_YEAR_MIN || filter.yearRange[1] !== DEFAULT_YEAR_MAX) {
    chips.push({
      id: 'yearRange',
      label: `${filter.yearRange[0]}-${filter.yearRange[1]}`,
      remove: (current) => ({ ...current, yearRange: [DEFAULT_YEAR_MIN, DEFAULT_YEAR_MAX] }),
    });
  }

  return chips;
};

const buildCollectionChips = (filter: FilterState, t: TFunction): ActiveFilterChip[] => {
  const chips: ActiveFilterChip[] = [];

  for (const id of filter.platformIds) {
    chips.push({
      id: `platform-${id}`,
      label: translatedName(t, 'platforms', id, PLATFORM_NAMES),
      remove: (current) => ({
        ...current,
        platformIds: current.platformIds.filter((item) => item !== id),
      }),
    });
  }

  for (const id of filter.genreIds) {
    chips.push({
      id: `genre-${id}`,
      label: translatedName(t, 'genres', id, GENRE_NAMES),
      remove: (current) => ({
        ...current,
        genreIds: current.genreIds.filter((item) => item !== id),
      }),
    });
  }

  for (const id of filter.themeIds) {
    chips.push({
      id: `theme-${id}`,
      label: translatedName(t, 'themes', id, THEME_NAMES),
      remove: (current) => ({
        ...current,
        themeIds: current.themeIds.filter((item) => item !== id),
      }),
    });
  }

  return chips;
};

const buildScalarChips = (filter: FilterState, t: TFunction): ActiveFilterChip[] => {
  const chips: ActiveFilterChip[] = [];

  if (filter.categoryId !== null) {
    const id = filter.categoryId;
    chips.push({
      id: `category-${id}`,
      label: translatedName(t, 'gameCategory', id, CATEGORY_NAMES),
      remove: (current) => ({ ...current, categoryId: null }),
    });
  }

  if (filter.statusId !== null) {
    const id = filter.statusId;
    chips.push({
      id: `status-${id}`,
      label: translatedName(t, 'gameStatus', id, STATUS_NAMES),
      remove: (current) => ({ ...current, statusId: null }),
    });
  }

  if (filter.gameModeId !== null) {
    const id = filter.gameModeId;
    chips.push({
      id: `mode-${id}`,
      label: translatedName(t, 'gameModes', id, MODE_NAMES),
      remove: (current) => ({ ...current, gameModeId: null }),
    });
  }

  if (filter.perspectiveId !== null) {
    const id = filter.perspectiveId;
    chips.push({
      id: `perspective-${id}`,
      label: translatedName(t, 'perspectives', id, PERSPECTIVE_NAMES),
      remove: (current) => ({ ...current, perspectiveId: null }),
    });
  }

  return chips;
};

const buildMetricsChips = (filter: FilterState): ActiveFilterChip[] => {
  const chips: ActiveFilterChip[] = [];

  if (filter.minRating !== null && filter.minRating > 0) {
    chips.push({
      id: 'minRating',
      label: `>= ${(filter.minRating / 10).toFixed(1)} ★`,
      remove: (current) => ({ ...current, minRating: null }),
    });
  }

  if (filter.ageRatingOrg !== null) {
    const orgName = ORG_NAMES.get(filter.ageRatingOrg) ?? String(filter.ageRatingOrg);
    const valName =
      filter.ageRatingValue !== null
        ? (RATING_VALUE_NAMES.get(filter.ageRatingValue) ?? String(filter.ageRatingValue))
        : null;
    chips.push({
      id: 'ageRating',
      label: valName !== null ? `${orgName} ${valName}` : orgName,
      remove: (current) => ({ ...current, ageRatingOrg: null, ageRatingValue: null }),
    });
  }

  return chips;
};

export const buildActiveFilterChips = (filter: FilterState, t: TFunction): ActiveFilterChip[] => [
  ...buildTextAndTimelineChips(filter, t),
  ...buildCollectionChips(filter, t),
  ...buildScalarChips(filter, t),
  ...buildMetricsChips(filter),
];

export const toggleMainGamesOnly = (filter: FilterState): FilterState => ({
  ...filter,
  categoryId: filter.categoryId === 0 ? null : 0,
});
