import { IGDB_GAME_FIELDS } from './igdbClient.js';
import { parseSearchTerms } from './searchUtils.js';

export interface QueryParams {
  search?: string;
  platformId?: number;
  platformIds?: number[];
  yearRange?: [number, number];
  genreIds?: number[];
  themeIds?: number[];
  gameModeId?: number;
  perspectiveId?: number;
  categoryId?: number;
  statusId?: number;
  developerName?: string;
  minRating?: number;
  ageRatingOrg?: number;
  ageRatingValue?: number;
}

const stripControlChars = (value: string): string => {
  let cleaned = '';
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    cleaned += code <= 31 || code === 127 ? ' ' : ch;
  }
  return cleaned.replace(/\s+/g, ' ').trim();
};

export const escapeApicalypseString = (value: string): string =>
  stripControlChars(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');

const appendArrayClauses = (params: QueryParams, clauses: string[]): void => {
  const arrayFilters: readonly [number[] | undefined, string][] = [
    [params.platformIds, 'platforms'],
    [params.genreIds, 'genres'],
    [params.themeIds, 'themes'],
  ];

  for (const [ids, field] of arrayFilters) {
    if (ids !== undefined && ids.length > 0) {
      clauses.push(`${field} = (${ids.join(',')})`);
    }
  }
};

const appendScalarClauses = (params: QueryParams, clauses: string[]): void => {
  if (params.gameModeId !== undefined) {
    clauses.push(`game_modes = (${params.gameModeId})`);
  }
  if (params.perspectiveId !== undefined) {
    clauses.push(`player_perspectives = (${params.perspectiveId})`);
  }
  if (params.categoryId !== undefined) {
    clauses.push(
      params.categoryId === 0
        ? '(category = 0 | category = null)'
        : `game_type = (${params.categoryId})`,
    );
  }
  if (params.statusId !== undefined) {
    clauses.push(
      params.statusId === 0 ? '(status = 0 | status = null)' : `status = (${params.statusId})`,
    );
  }
  if (params.minRating !== undefined) {
    clauses.push(`total_rating >= ${params.minRating}`);
  }
  if (params.ageRatingOrg !== undefined) {
    clauses.push(`age_ratings.organization = (${params.ageRatingOrg})`);
  }
  if (params.ageRatingValue !== undefined) {
    clauses.push(`age_ratings.rating_category = (${params.ageRatingValue})`);
  }
};

const buildFilterClauses = (params: QueryParams): string[] => {
  const clauses: string[] = [];

  if (params.developerName) {
    const escapedDev = escapeApicalypseString(params.developerName);
    if (escapedDev.length > 0) {
      clauses.push(`involved_companies.company.name ~ *"${escapedDev}"*`);
    }
  }

  if (params.yearRange !== undefined) {
    const [startYear, endYear] = params.yearRange;
    const startTimestamp = Math.floor(new Date(`${startYear}-01-01`).getTime() / 1000);
    const endTimestamp = Math.floor(new Date(`${endYear}-12-31`).getTime() / 1000);
    clauses.push(`first_release_date >= ${startTimestamp}`);
    clauses.push(`first_release_date <= ${endTimestamp}`);
  }

  appendArrayClauses(params, clauses);
  appendScalarClauses(params, clauses);
  return clauses;
};

const FIRST_KEYWORD_FIELDS = ['name', 'alternative_names.name', 'summary', 'keywords.name'] as const;
const SECOND_KEYWORD_FIELDS = ['name', 'alternative_names.name', 'keywords.name'] as const;
const LATER_KEYWORD_FIELDS = ['keywords.name'] as const;

const fieldsForKeywordIndex = (index: number): readonly string[] => {
  if (index === 0) return FIRST_KEYWORD_FIELDS;
  if (index === 1) return SECOND_KEYWORD_FIELDS;
  return LATER_KEYWORD_FIELDS;
};

const buildBroadTextClauses = (searchTerm: string): string[] => {
  const keywords = parseSearchTerms(searchTerm);
  if (keywords.length === 0) {
    return [];
  }

  const allClauses = new Set<string>();
  keywords.forEach((keyword, index) => {
    const escapedKeyword = escapeApicalypseString(keyword);
    if (escapedKeyword.length === 0) {
      return;
    }
    for (const field of fieldsForKeywordIndex(index)) {
      allClauses.add(`${field} ~ *"${escapedKeyword}"*`);
    }
  });

  return [...allClauses];
};

const formatSubQuery = (name: string, whereClauses: readonly string[], limit: number): string => {
  const lines = [`query games "${name}" {`, `\tfields ${IGDB_GAME_FIELDS};`];
  if (whereClauses.length > 0) {
    lines.push(`\twhere ${whereClauses.join(' & ')};`);
  }
  lines.push(`\tlimit ${limit};`, '};');
  return lines.join('\n');
};

export const buildIgdbQuery = (params: QueryParams): string => {
  const filterClauses = buildFilterClauses(params);

  if (!params.search) {
    const whereString = filterClauses.length > 0 ? `where ${filterClauses.join(' & ')};` : '';
    return `fields ${IGDB_GAME_FIELDS}; ${whereString} limit 200;`;
  }

  const escapedSearch = escapeApicalypseString(params.search);
  const strictTextClause = `(name ~ *"${escapedSearch}"* | alternative_names.name ~ *"${escapedSearch}"*)`;
  const strictQuery = formatSubQuery('Strict', [...filterClauses, strictTextClause], 100);

  const broadTextClauses = buildBroadTextClauses(params.search);
  const allBroadClauses =
    broadTextClauses.length > 0
      ? [...filterClauses, `(${broadTextClauses.join(' | ')})`]
      : [...filterClauses];
  const broadQuery = formatSubQuery('Broad', allBroadClauses, 300);

  return `${strictQuery}\n\n${broadQuery}`;
};
