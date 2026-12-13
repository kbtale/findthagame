import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import type { FilterState } from '@/models/AppTypes';
import { buildActiveFilterChips, toggleMainGamesOnly } from '../activeFilterChips';

const mockT = ((key: string, fallback?: string) => fallback ?? key) as unknown as TFunction;

const emptyFilter = (): FilterState => ({
  search: '',
  platformIds: [],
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

describe('activeFilterChips', () => {
  it('returns no chips for default empty filter state', () => {
    expect(buildActiveFilterChips(emptyFilter(), mockT)).toEqual([]);
  });

  it('builds removable chips for active filters and clears dependent age rating values', () => {
    const active: FilterState = {
      ...emptyFilter(),
      search: 'clown racing',
      platformIds: [8, 6],
      yearRange: [2000, 2006],
      genreIds: [10],
      categoryId: 0,
      minRating: 75,
      ageRatingOrg: 1,
      ageRatingValue: 5,
    };

    const chips = buildActiveFilterChips(active, mockT);
    expect(chips.map((chip) => chip.id)).toEqual([
      'search',
      'yearRange',
      'platform-8',
      'platform-6',
      'genre-10',
      'category-0',
      'minRating',
      'ageRating',
    ]);

    const platformChip = chips.find((chip) => chip.id === 'platform-8');
    expect(platformChip?.remove(active).platformIds).toEqual([6]);

    const ageChip = chips.find((chip) => chip.id === 'ageRating');
    expect(ageChip?.label).toBe('ESRB T');
    const afterAgeRemove = ageChip?.remove(active);
    expect(afterAgeRemove?.ageRatingOrg).toBeNull();
    expect(afterAgeRemove?.ageRatingValue).toBeNull();
  });

  it('toggles Main Games Only categoryId between 0 and null', () => {
    const base = emptyFilter();
    const enabled = toggleMainGamesOnly(base);
    expect(enabled.categoryId).toBe(0);
    expect(toggleMainGamesOnly(enabled).categoryId).toBeNull();
  });
});
