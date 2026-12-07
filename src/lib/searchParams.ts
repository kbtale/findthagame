import type { FilterState } from '@/models/AppTypes';

const readString = (params: Record<string, unknown>, key: string): string | undefined => {
  const value = params[key];
  return typeof value === 'string' ? value : undefined;
};

const parseNumArray = (val: string | undefined): number[] => {
  if (!val) {
    return [];
  }
  return val
    .split(',')
    .map((part) => Number(part))
    .filter((num) => Number.isFinite(num));
};

const parseOptionalInt = (val: string | undefined): number | null => {
  if (val === undefined || val === '') {
    return null;
  }
  const parsed = Number.parseInt(val, 10);
  return Number.isNaN(parsed) ? null : parsed;
};

const parseYearBound = (val: string | undefined, fallback: number): number => {
  const parsed = parseOptionalInt(val);
  return parsed !== null && parsed > 0 ? parsed : fallback;
};

const assignOptionalParam = (
  params: Record<string, string>,
  key: string,
  value: number | null,
): void => {
  if (value !== null) {
    params[key] = String(value);
  }
};

const assignListParam = (
  params: Record<string, string>,
  key: string,
  values: readonly number[],
): void => {
  if (values.length > 0) {
    params[key] = values.join(',');
  }
};

export const filterToSearchParams = (filter: FilterState): Record<string, string> => {
  const params: Record<string, string> = {};

  if (filter.search) params.q = filter.search;
  if (filter.developerName) params.dev = filter.developerName;
  if (filter.yearRange[0] !== 1970) params.yr0 = String(filter.yearRange[0]);
  if (filter.yearRange[1] !== 2026) params.yr1 = String(filter.yearRange[1]);

  assignListParam(params, 'p', filter.platformIds);
  assignListParam(params, 'g', filter.genreIds);
  assignListParam(params, 't', filter.themeIds);

  assignOptionalParam(params, 'gm', filter.gameModeId);
  assignOptionalParam(params, 'pr', filter.perspectiveId);
  assignOptionalParam(params, 'c', filter.categoryId);
  assignOptionalParam(params, 's', filter.statusId);
  assignOptionalParam(params, 'mr', filter.minRating);
  assignOptionalParam(params, 'arO', filter.ageRatingOrg);
  assignOptionalParam(params, 'arV', filter.ageRatingValue);

  return params;
};

export const searchParamsToFilter = (params: Record<string, unknown>): FilterState => ({
  search: readString(params, 'q') ?? '',
  platformIds: parseNumArray(readString(params, 'p')),
  yearRange: [
    parseYearBound(readString(params, 'yr0'), 1970),
    parseYearBound(readString(params, 'yr1'), 2026),
  ],
  genreIds: parseNumArray(readString(params, 'g')),
  themeIds: parseNumArray(readString(params, 't')),
  gameModeId: parseOptionalInt(readString(params, 'gm')),
  perspectiveId: parseOptionalInt(readString(params, 'pr')),
  categoryId: parseOptionalInt(readString(params, 'c')),
  statusId: parseOptionalInt(readString(params, 's')),
  developerName: readString(params, 'dev') ?? '',
  minRating: parseOptionalInt(readString(params, 'mr')),
  ageRatingOrg: parseOptionalInt(readString(params, 'arO')),
  ageRatingValue: parseOptionalInt(readString(params, 'arV')),
});

export const hasAnyFilter = (params: Record<string, unknown>): boolean =>
  Object.keys(params).length > 0;
