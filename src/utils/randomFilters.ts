import {
  GAME_CATEGORIES,
  GAME_MODES,
  GAME_STATUSES,
  GENRES,
  PERSPECTIVES,
  PLATFORMS,
  THEMES,
} from '@/config/constants';
import type { FilterState } from '@/models/AppTypes';

interface CatalogItem {
  id: number;
}

const maybeEmpty = <T>(generator: () => T | null): T | null =>
  Math.random() < 0.6 ? null : generator();

const randomIdFrom = (arr: readonly CatalogItem[]): number | null =>
  arr[Math.floor(Math.random() * arr.length)]?.id ?? null;

const randomSubset = (arr: readonly CatalogItem[], maxCount: number): number[] => {
  const count = Math.floor(Math.random() * (maxCount + 1));
  if (count === 0) {
    return [];
  }
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((item) => item.id);
};

const randomYearRange = (): [number, number] | null => {
  if (Math.random() < 0.6) {
    return null;
  }
  const currentYear = new Date().getFullYear();
  const startYear = 1970 + Math.floor(Math.random() * (currentYear - 1970));
  const endYear = startYear + Math.floor(Math.random() * (currentYear - startYear + 1));
  return [startYear, endYear];
};

export function generateRandomFilters(): FilterState {
  const yearRange = randomYearRange();
  const pickedPlatformId = Math.random() < 0.6 ? null : randomIdFrom(PLATFORMS);

  return {
    search: '',
    developerName: '',
    platformIds: pickedPlatformId !== null ? [pickedPlatformId] : [],
    gameModeId: maybeEmpty(() => randomIdFrom(GAME_MODES)),
    perspectiveId: maybeEmpty(() => randomIdFrom(PERSPECTIVES)),
    categoryId: maybeEmpty(() => randomIdFrom(GAME_CATEGORIES)),
    statusId: maybeEmpty(() => randomIdFrom(GAME_STATUSES)),
    genreIds: Math.random() < 0.6 ? [] : randomSubset(GENRES, 3),
    themeIds: Math.random() < 0.6 ? [] : randomSubset(THEMES, 3),
    yearRange: yearRange ?? [1970, new Date().getFullYear()],
    minRating: maybeEmpty(() => Math.floor(Math.random() * 5) * 20),
    ageRatingOrg: null,
    ageRatingValue: null,
  };
}
