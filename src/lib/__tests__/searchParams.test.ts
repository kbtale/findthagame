import { describe, expect, it } from 'vitest';
import type { FilterState } from '@/models/AppTypes';
import { filterToSearchParams, hasAnyFilter, searchParamsToFilter } from '../searchParams';

describe('searchParams', () => {
  it('round-trips populated filters through URL query params', () => {
    const filter: FilterState = {
      search: 'zelda',
      platformIds: [19, 130],
      yearRange: [1991, 2017],
      genreIds: [12, 31],
      themeIds: [17],
      gameModeId: 1,
      perspectiveId: 2,
      categoryId: 0,
      statusId: 0,
      developerName: 'Nintendo',
      minRating: 85,
      ageRatingOrg: 1,
      ageRatingValue: 4,
    };

    const params = filterToSearchParams(filter);
    const parsed = searchParamsToFilter(params);

    expect(parsed).toEqual(filter);
    expect(hasAnyFilter(params)).toBe(true);
  });

  it('returns default filter state when params are empty or invalid', () => {
    expect(hasAnyFilter({})).toBe(false);
    expect(searchParamsToFilter({ p: 'abc,6', yr0: 'not-a-year', gm: 'nope' })).toEqual({
      search: '',
      platformIds: [6],
      yearRange: [1970, 2026],
      genreIds: [],
      themeIds: [],
      gameModeId: null,
      perspectiveId: null,
      categoryId: null,
      statusId: null,
      developerName: '',
      minRating: null,
      ageRatingOrg: null,
      ageRatingValue: null,
    });
  });
});
