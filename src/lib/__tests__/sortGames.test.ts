import { describe, expect, it } from 'vitest';
import { parseSortOption, parseViewMode } from '../sortGames';

describe('sortGames helpers', () => {
  it('parses valid view modes and falls back to card', () => {
    expect(parseViewMode('card')).toBe('card');
    expect(parseViewMode('list')).toBe('list');
    expect(parseViewMode('screenshots')).toBe('screenshots');
    expect(parseViewMode('unknown')).toBe('card');
    expect(parseViewMode(null)).toBe('card');
  });

  it('parses valid sort options and falls back to relevance', () => {
    expect(parseSortOption('newest')).toBe('newest');
    expect(parseSortOption('ratingDesc')).toBe('ratingDesc');
    expect(parseSortOption('invalid')).toBe('relevance');
  });
});
