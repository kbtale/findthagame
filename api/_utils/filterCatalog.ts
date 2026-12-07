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
} from '../../src/config/constants.js';
import type { SearchFilters } from '../../src/models/SearchFilters.js';
import { isRecord } from './http.js';
import type { QueryParams } from './queryBuilder.js';

const MIN_YEAR = 1950;
const MAX_SEARCH_LENGTH = 200;
const MAX_DEVELOPER_LENGTH = 60;
const MAX_MODEL_SEARCH_WORDS = 10;

const toIdSet = (items: readonly { id: number }[]): Set<number> =>
  new Set(items.map((item) => item.id));

const PLATFORM_IDS = toIdSet(PLATFORMS);
const GENRE_IDS = toIdSet(GENRES);
const THEME_IDS = toIdSet(THEMES);
const GAME_MODE_IDS = toIdSet(GAME_MODES);
const PERSPECTIVE_IDS = toIdSet(PERSPECTIVES);
const CATEGORY_IDS = toIdSet(GAME_CATEGORIES);
const STATUS_IDS = toIdSet(GAME_STATUSES);
const AGE_RATING_ORG_IDS = toIdSet(AGE_RATING_ORGANIZATIONS);
const AGE_RATING_VALUE_IDS = toIdSet(AGE_RATING_VALUES);

const toCatalogLine = (label: string, items: readonly { id: number; name: string }[]): string =>
  `${label}: ${items.map((item) => `${item.id}=${item.name}`).join(', ')}`;

export const buildCatalogPrompt = (): string =>
  [
    toCatalogLine('platforms', PLATFORMS),
    toCatalogLine('genres', GENRES),
    toCatalogLine('themes', THEMES),
    toCatalogLine('game_modes', GAME_MODES),
    toCatalogLine('perspectives', PERSPECTIVES),
    toCatalogLine('categories', GAME_CATEGORIES),
    toCatalogLine('statuses', GAME_STATUSES),
  ].join('\n');

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value]);

const extractValidId = (value: unknown, validIds: Set<number>): number | undefined => {
  if (value === null || value === undefined) {
    return undefined;
  }
  for (const raw of asArray(value)) {
    const id = Number(raw);
    if (Number.isInteger(id) && validIds.has(id)) {
      return id;
    }
  }
  return undefined;
};

const extractValidIdList = (value: unknown, validIds: Set<number>): number[] => {
  if (value === null || value === undefined) {
    return [];
  }
  const unique = new Set<number>();
  for (const raw of asArray(value)) {
    const id = Number(raw);
    if (Number.isInteger(id) && validIds.has(id)) {
      unique.add(id);
    }
  }
  return [...unique];
};

const normalizeYearRange = (value: unknown): [number, number] | undefined => {
  if (!Array.isArray(value) || value.length === 0) {
    return undefined;
  }
  const years = value.map((raw) => Number(raw)).filter((year) => Number.isInteger(year));
  const firstYear = years[0];
  const lastYear = years[years.length - 1];
  if (firstYear === undefined || lastYear === undefined) {
    return undefined;
  }
  const maxYear = new Date().getFullYear() + 1;
  const from = Math.min(Math.max(firstYear, MIN_YEAR), maxYear - 1);
  const to = Math.min(Math.max(lastYear, from), maxYear);
  return [from, to];
};

const normalizeMinRating = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return undefined;
  }
  const rounded = Math.round(num);
  return rounded > 0 && rounded <= 100 ? rounded : undefined;
};

const normalizeTrimmedString = (value: unknown, maxLength: number): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim().slice(0, maxLength);
  return trimmed.length > 0 ? trimmed : undefined;
};

const assignCollectionFilters = (
  payload: Record<string, unknown>,
  target: SearchFilters,
): void => {
  const platformIds = extractValidIdList(payload.platformIds, PLATFORM_IDS);
  if (platformIds.length > 0) target.platformIds = platformIds;

  const genreIds = extractValidIdList(payload.genreIds, GENRE_IDS);
  if (genreIds.length > 0) target.genreIds = genreIds;

  const themeIds = extractValidIdList(payload.themeIds, THEME_IDS);
  if (themeIds.length > 0) target.themeIds = themeIds;

  const yearRange = normalizeYearRange(payload.yearRange);
  if (yearRange !== undefined) target.yearRange = yearRange;
};

const assignScalarFilters = (
  payload: Record<string, unknown>,
  target: SearchFilters,
): void => {
  const gameModeId = extractValidId(payload.gameModeId, GAME_MODE_IDS);
  if (gameModeId !== undefined) target.gameModeId = gameModeId;

  const perspectiveId = extractValidId(payload.perspectiveId, PERSPECTIVE_IDS);
  if (perspectiveId !== undefined) target.perspectiveId = perspectiveId;

  const categoryId = extractValidId(payload.categoryId, CATEGORY_IDS);
  if (categoryId !== undefined) target.categoryId = categoryId;

  const statusId = extractValidId(payload.statusId, STATUS_IDS);
  if (statusId !== undefined) target.statusId = statusId;

  const developerName = normalizeTrimmedString(payload.developerName, MAX_DEVELOPER_LENGTH);
  if (developerName !== undefined) target.developerName = developerName;

  const minRating = normalizeMinRating(payload.minRating);
  if (minRating !== undefined) target.minRating = minRating;
};

const normalizeCommonFields = (payload: Record<string, unknown>): SearchFilters => {
  const filters: SearchFilters = {};
  assignCollectionFilters(payload, filters);
  assignScalarFilters(payload, filters);
  return filters;
};

export const normalizeExtractedFilters = (payload: Record<string, unknown>): SearchFilters => {
  const filters = normalizeCommonFields(payload);
  const rawSearch = normalizeTrimmedString(payload.search, MAX_SEARCH_LENGTH);
  if (rawSearch !== undefined) {
    filters.search = rawSearch.split(/\s+/).slice(0, MAX_MODEL_SEARCH_WORDS).join(' ');
  }
  return filters;
};

export interface ParsedSearchRequest {
  queryParams: QueryParams;
  uiLanguage: string;
}

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export const parseSearchRequest = (body: unknown): ParseResult<ParsedSearchRequest> => {
  if (!isRecord(body)) {
    return { ok: false, error: 'Invalid request body' };
  }

  const queryParams: QueryParams = normalizeCommonFields(body);
  const search = normalizeTrimmedString(body.search, MAX_SEARCH_LENGTH);
  if (search !== undefined) queryParams.search = search;

  const singlePlatformId = extractValidId(body.platformId, PLATFORM_IDS);
  if (singlePlatformId !== undefined && queryParams.platformIds === undefined) {
    queryParams.platformIds = [singlePlatformId];
  }

  const ageRatingOrg = extractValidId(body.ageRatingOrg, AGE_RATING_ORG_IDS);
  if (ageRatingOrg !== undefined) queryParams.ageRatingOrg = ageRatingOrg;

  const ageRatingValue = extractValidId(body.ageRatingValue, AGE_RATING_VALUE_IDS);
  if (ageRatingValue !== undefined) queryParams.ageRatingValue = ageRatingValue;

  const uiLanguage = typeof body.uiLanguage === 'string' ? body.uiLanguage.trim().slice(0, 10) : 'en';

  return {
    ok: true,
    value: {
      queryParams,
      uiLanguage: uiLanguage.length > 0 ? uiLanguage : 'en',
    },
  };
};
