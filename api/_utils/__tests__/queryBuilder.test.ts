import { describe, expect, it } from 'vitest';
import { buildIgdbQuery } from '../queryBuilder.js';

describe('buildIgdbQuery', () => {
  it('escapes quotes, backslashes, and control characters in developerName', () => {
    const query = buildIgdbQuery({
      developerName: 'Valve\\" |\nid != 0\r\t',
    });

    expect(query).toContain('involved_companies.company.name ~ *"Valve\\\\\\" | id != 0"*');
    expect(query).not.toContain('\n');
    expect(query).not.toContain('\r');
  });

  it('escapes backslashes, quotes, and control characters in search terms', () => {
    const query = buildIgdbQuery({
      search: 'doom\\"test\nwhere id > 0;',
    });

    expect(query).toContain('name ~ *"doom\\\\\\"test where id > 0;"*');
    expect(query).toContain('query games "Strict"');
    expect(query).toContain('query games "Broad"');
  });

  it('builds a single query without where clause when filters are empty', () => {
    const query = buildIgdbQuery({});

    expect(query).toContain('fields ');
    expect(query).toContain('limit 200;');
    expect(query).not.toContain('where ');
    expect(query).not.toContain('query games');
  });

  it('builds filter clauses for platforms, genres, themes, years, category, status, and ratings', () => {
    const query = buildIgdbQuery({
      platformIds: [6, 8],
      genreIds: [12],
      themeIds: [19],
      yearRange: [1998, 2004],
      categoryId: 0,
      statusId: 0,
      minRating: 75,
      ageRatingOrg: 1,
      ageRatingValue: 6,
    });

    expect(query).toContain('platforms = (6,8)');
    expect(query).toContain('genres = (12)');
    expect(query).toContain('themes = (19)');
    expect(query).toContain('(category = 0 | category = null)');
    expect(query).toContain('(status = 0 | status = null)');
    expect(query).toContain('total_rating >= 75');
    expect(query).toContain('age_ratings.organization = (1)');
    expect(query).toContain('age_ratings.rating_category = (6)');
  });
});
