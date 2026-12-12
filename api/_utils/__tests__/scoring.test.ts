import { describe, expect, it } from 'vitest';
import type { IGDBCompany, IGDBGame } from '../../../src/models/IGDBTypes.js';
import { calculateMatchScore, evaluateMatch } from '../scoring.js';

const baseGame = (overrides: Partial<IGDBGame> = {}): IGDBGame => ({
  id: 1,
  name: 'Silent Hill 2',
  category: 0,
  ...overrides,
});

describe('calculateMatchScore', () => {
  it('scores exact matches higher than partial and multi-keyword matches', () => {
    const exact = calculateMatchScore(baseGame({ name: 'Silent Hill' }), { search: 'silent hill' });
    const partial = calculateMatchScore(baseGame({ name: 'Silent Hill 2' }), { search: 'silent hill' });
    const summaryOnly = calculateMatchScore(
      baseGame({ name: 'Other Game', summary: 'A fog-covered silent town on a hill' }),
      { search: 'silent hill' },
    );

    expect(exact).toBeGreaterThan(partial);
    expect(partial).toBeGreaterThan(summaryOnly);
    expect(summaryOnly).toBeGreaterThan(0);
  });

  it('applies platform mismatch penalty when requested platform is missing', () => {
    const matched = calculateMatchScore(
      baseGame({ platforms: [{ id: 8, name: 'PlayStation 2' }] }),
      { search: 'Silent Hill 2', platformIds: [8] },
    );
    const mismatched = calculateMatchScore(
      baseGame({ platforms: [{ id: 6, name: 'PC' }] }),
      { search: 'Silent Hill 2', platformIds: [8] },
    );

    expect(matched).toBeGreaterThan(mismatched);
    expect(mismatched).toBeCloseTo(matched * 0.3, 5);
  });

  it('handles involved_companies entries with missing company without throwing', () => {
    const malformedCompany = {
      id: 10,
      developer: true,
      publisher: false,
      porting: false,
      supporting: false,
    } as unknown as IGDBCompany;

    const validCompany: IGDBCompany = {
      id: 11,
      developer: true,
      publisher: false,
      porting: false,
      supporting: false,
      company: { id: 2, name: 'Konami' },
    };

    const score = calculateMatchScore(
      baseGame({ involved_companies: [malformedCompany, validCompany] }),
      { search: 'Silent Hill 2', developerName: 'konami' },
    );

    expect(score).toBeGreaterThan(6);
  });

  it('applies year penalty and age rating bonus', () => {
    const release2001 = Math.floor(new Date('2001-09-24T00:00:00Z').getTime() / 1000);
    const inRange = calculateMatchScore(
      baseGame({
        first_release_date: release2001,
        age_ratings: [{ id: 1, organization: 1, rating_category: 6 }],
      }),
      { search: 'Silent Hill 2', yearRange: [2000, 2005], ageRatingOrg: 1, ageRatingValue: 6 },
    );
    const outOfRange = calculateMatchScore(
      baseGame({ first_release_date: release2001 }),
      { search: 'Silent Hill 2', yearRange: [2010, 2020] },
    );

    expect(inRange).toBeGreaterThan(outOfRange);
  });

  it('returns structured match reasons for title, platform, genre, company, and year', () => {
    const release2001 = Math.floor(new Date('2001-09-24T00:00:00Z').getTime() / 1000);
    const result = evaluateMatch(
      baseGame({
        name: 'Silent Hill 2',
        first_release_date: release2001,
        platforms: [{ id: 8, name: 'PlayStation 2' }],
        genres: [{ id: 31, name: 'Adventure' }],
        involved_companies: [
          {
            id: 1,
            developer: true,
            publisher: false,
            porting: false,
            supporting: false,
            company: { id: 2, name: 'Konami' },
          },
        ],
      }),
      {
        search: 'silent hill',
        platformIds: [8],
        genreIds: [31],
        developerName: 'konami',
        yearRange: [2000, 2005],
      },
    );

    expect(result.score).toBeGreaterThan(0);
    expect(result.reasons).toEqual([
      { kind: 'titleMatch' },
      { kind: 'genre', name: 'Adventure' },
      { kind: 'platform', name: 'PlayStation 2' },
      { kind: 'company', name: 'Konami', role: 'developer' },
      { kind: 'year', year: 2001 },
    ]);
  });
});
