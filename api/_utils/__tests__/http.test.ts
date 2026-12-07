import { describe, expect, it } from 'vitest';
import { normalizeExtractedFilters, parseSearchRequest } from '../filterCatalog.js';
import { parsePositiveIntId } from '../http.js';

describe('boundary parsers', () => {
  it('accepts strictly positive integer strings and rejects malformed values', () => {
    expect(parsePositiveIntId('42')).toBe(42);
    expect(parsePositiveIntId('0')).toBeNull();
    expect(parsePositiveIntId('-1')).toBeNull();
    expect(parsePositiveIntId('42abc')).toBeNull();
    expect(parsePositiveIntId('3.14')).toBeNull();
    expect(parsePositiveIntId(undefined)).toBeNull();
  });

  it('normalizes and allowlists catalog IDs and clamps ranges in search requests', () => {
    const parsed = parseSearchRequest({
      search: '   resident evil   ',
      platformIds: [8, 999999, 8],
      yearRange: [1900, 2999],
      minRating: 120,
      developerName: 'Capcom',
      uiLanguage: 'es',
    });

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.uiLanguage).toBe('es');
      expect(parsed.value.queryParams.search).toBe('resident evil');
      expect(parsed.value.queryParams.platformIds).toEqual([8]);
      expect(parsed.value.queryParams.yearRange?.[0]).toBe(1950);
      expect(parsed.value.queryParams.minRating).toBeUndefined();
      expect(parsed.value.queryParams.developerName).toBe('Capcom');
    }
  });

  it('truncates extracted model search strings to 10 words', () => {
    const normalized = normalizeExtractedFilters({
      search: 'one two three four five six seven eight nine ten eleven twelve',
      platformIds: [6],
    });

    expect(normalized.search).toBe('one two three four five six seven eight nine ten');
    expect(normalized.platformIds).toEqual([6]);
  });
});
