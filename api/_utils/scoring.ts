import type { IGDBGame, IGDBNamedItem } from '../../src/models/IGDBTypes.js';
import type { CompanyRole, MatchReason } from '../../src/models/MatchReason.js';
import type { QueryParams } from './queryBuilder.js';
import { parseSearchTerms } from './searchUtils.js';

const MAX_REASONS = 6;

const WEIGHTS = {
  text: {
    exactName: 3.0,
    partialName: 1.5,
    keywordMatch: 0.4,
    keyword: 0.8,
    altName: 0.5,
    context: 0.3,
  },
  multipliers: {
    platform: {
      match: 1.0,
      mismatch: 0.3,
    },
    unwantedDLC: 0.5,
    cancelledBoost: 1.5,
    company: {
      developer: 2.2,
      publisher: 1.8,
      porting: 1.3,
      supporting: 1.2,
      none: 1.0,
    },
  },
  bonuses: {
    yearPenaltyPerYear: -0.1,
    ageRatingMatch: 0.2,
  },
} as const;

const containsTerm = (items: readonly IGDBNamedItem[] | undefined, term: string): boolean =>
  items?.some((item) => item.name.toLowerCase().includes(term)) ?? false;

const includesTerm = (text: string | undefined, term: string): boolean =>
  text?.toLowerCase().includes(term) ?? false;

const matchesId = (items: readonly IGDBNamedItem[] | undefined, id: number | undefined): boolean =>
  id !== undefined && (items?.some((item) => item.id === id) ?? false);

const overlap = (
  items: readonly IGDBNamedItem[] | undefined,
  ids: readonly number[] | undefined,
): number => {
  if (!ids?.length || !items?.length) {
    return 0;
  }
  const gameIds = new Set(items.map((item) => item.id));
  return ids.filter((id) => gameIds.has(id)).length / ids.length;
};

const matchesKeywordInGame = (game: IGDBGame, lowerName: string, keyword: string): boolean =>
  lowerName.includes(keyword) ||
  containsTerm(game.keywords, keyword) ||
  containsTerm(game.alternative_names, keyword) ||
  includesTerm(game.summary, keyword) ||
  includesTerm(game.storyline, keyword);

const scoreMultiKeywords = (game: IGDBGame, lowerName: string, term: string): number => {
  const keywords = parseSearchTerms(term);
  if (keywords.length <= 1) {
    return 0;
  }
  const hits = keywords.filter((keyword) => matchesKeywordInGame(game, lowerName, keyword)).length;
  return hits * WEIGHTS.text.keywordMatch;
};

const scoreText = (game: IGDBGame, term: string, reasons: MatchReason[]): number => {
  if (!term) {
    return 0;
  }

  const lowerName = game.name.toLowerCase();
  const termLower = term.toLowerCase();
  const w = WEIGHTS.text;

  let score = 0;
  if (lowerName === termLower) {
    score += w.exactName;
    reasons.push({ kind: 'exactTitle' });
  } else if (lowerName.includes(termLower)) {
    score += w.partialName;
    reasons.push({ kind: 'titleMatch' });
  }

  if (containsTerm(game.keywords, termLower)) {
    score += w.keyword;
    reasons.push({ kind: 'keywordMatch' });
  }
  if (containsTerm(game.alternative_names, termLower)) {
    score += w.altName;
    reasons.push({ kind: 'altTitle' });
  }
  if (includesTerm(game.summary, termLower) || includesTerm(game.storyline, termLower)) {
    score += w.context;
    reasons.push({ kind: 'summaryMatch' });
  }

  const multiScore = scoreMultiKeywords(game, lowerName, term);
  if (multiScore > 0 && reasons.length === 0) {
    reasons.push({ kind: 'keywordMatch' });
  }
  return score + multiScore;
};

const collectMatchedItems = (
  items: readonly IGDBNamedItem[] | undefined,
  ids: readonly number[] | undefined,
): IGDBNamedItem[] => {
  if (!ids?.length || !items?.length) {
    return [];
  }
  const wanted = new Set(ids);
  return items.filter((item) => wanted.has(item.id));
};

const scoreMeta = (game: IGDBGame, query: QueryParams, reasons: MatchReason[]): number => {
  for (const genre of collectMatchedItems(game.genres, query.genreIds)) {
    reasons.push({ kind: 'genre', name: genre.name });
  }
  for (const theme of collectMatchedItems(game.themes, query.themeIds)) {
    reasons.push({ kind: 'theme', name: theme.name });
  }
  const matchedMode = game.game_modes?.find((item) => item.id === query.gameModeId);
  if (matchedMode !== undefined) {
    reasons.push({ kind: 'gameMode', name: matchedMode.name });
  }
  const matchedPerspective = game.player_perspectives?.find(
    (item) => item.id === query.perspectiveId,
  );
  if (matchedPerspective !== undefined) {
    reasons.push({ kind: 'perspective', name: matchedPerspective.name });
  }

  return (
    overlap(game.genres, query.genreIds) +
    overlap(game.themes, query.themeIds) +
    (matchesId(game.game_modes, query.gameModeId) ? 1 : 0) +
    (matchesId(game.player_perspectives, query.perspectiveId) ? 1 : 0)
  );
};

const getPlatformFilter = (query: QueryParams): readonly number[] => {
  if (query.platformIds && query.platformIds.length > 0) {
    return query.platformIds;
  }
  if (query.platformId !== undefined) {
    return [query.platformId];
  }
  return [];
};

const resolveCompanyRole = (entry: {
  developer: boolean;
  publisher: boolean;
  porting: boolean;
}): { role: CompanyRole; weight: number } => {
  const c = WEIGHTS.multipliers.company;
  if (entry.developer) return { role: 'developer', weight: c.developer };
  if (entry.publisher) return { role: 'publisher', weight: c.publisher };
  if (entry.porting) return { role: 'porting', weight: c.porting };
  return { role: 'supporting', weight: c.supporting };
};

const getCompanyMultiplier = (
  companies: IGDBGame['involved_companies'],
  targetName: string,
  reasons: MatchReason[],
): number => {
  const lowerTarget = targetName.toLowerCase();
  const match = companies?.find((co) => co.company?.name.toLowerCase().includes(lowerTarget));
  const companyName = match?.company?.name;
  if (!match || !companyName) {
    return WEIGHTS.multipliers.company.none;
  }
  const { role, weight } = resolveCompanyRole(match);
  reasons.push({ kind: 'company', name: companyName, role });
  return weight;
};

const calculateMultiplier = (
  game: IGDBGame,
  query: QueryParams,
  reasons: MatchReason[],
): number => {
  const m = WEIGHTS.multipliers;
  const platformFilter = getPlatformFilter(query);

  let platform = 1;
  if (platformFilter.length > 0) {
    const matchedPlatform = game.platforms?.find((p) => platformFilter.includes(p.id));
    if (matchedPlatform !== undefined) {
      platform = m.platform.match;
      reasons.push({ kind: 'platform', name: matchedPlatform.name });
    } else {
      platform = m.platform.mismatch;
    }
  }

  const category = game.category === 1 && query.categoryId !== 1 ? m.unwantedDLC : 1;
  const status = query.statusId === 6 && game.status === 6 ? m.cancelledBoost : 1;
  const company = query.developerName
    ? getCompanyMultiplier(game.involved_companies, query.developerName, reasons)
    : 1;

  return platform * category * status * company;
};

const calculateYearPenalty = (
  releaseDate: number | undefined,
  range: [number, number] | undefined,
  reasons: MatchReason[],
): number => {
  if (range === undefined || releaseDate === undefined) {
    return 0;
  }
  const [min, max] = range;
  const year = new Date(releaseDate * 1000).getFullYear();
  if (year < min) {
    return (min - year) * WEIGHTS.bonuses.yearPenaltyPerYear;
  }
  if (year > max) {
    return (year - max) * WEIGHTS.bonuses.yearPenaltyPerYear;
  }
  if (min !== 1970 || max !== 2026) {
    reasons.push({ kind: 'year', year });
  }
  return 0;
};

const matchesAgeRating = (ratings: IGDBGame['age_ratings'], query: QueryParams): boolean => {
  if (query.ageRatingOrg === undefined && query.ageRatingValue === undefined) {
    return false;
  }
  return (
    ratings?.some(
      (rating) =>
        (query.ageRatingOrg === undefined || rating.organization === query.ageRatingOrg) &&
        (query.ageRatingValue === undefined || rating.rating_category === query.ageRatingValue),
    ) ?? false
  );
};

const calculateBonuses = (
  game: IGDBGame,
  query: QueryParams,
  reasons: MatchReason[],
): number => {
  const yearPenalty = calculateYearPenalty(game.first_release_date, query.yearRange, reasons);
  const hasAgeMatch = matchesAgeRating(game.age_ratings, query);
  if (hasAgeMatch) {
    reasons.push({ kind: 'ageRating' });
  }
  const ageBonus = hasAgeMatch ? WEIGHTS.bonuses.ageRatingMatch : 0;
  return yearPenalty + ageBonus;
};

export interface MatchEvaluation {
  score: number;
  reasons: MatchReason[];
}

export const evaluateMatch = (game: IGDBGame, query: QueryParams): MatchEvaluation => {
  const reasons: MatchReason[] = [];
  const searchTerm = query.search?.toLowerCase().trim() ?? '';
  const textScore = scoreText(game, searchTerm, reasons);
  const metaScore = scoreMeta(game, query, reasons);
  const multiplier = calculateMultiplier(game, query, reasons);
  const bonuses = calculateBonuses(game, query, reasons);

  return {
    score: Math.max(0, (textScore + metaScore) * multiplier + bonuses),
    reasons: reasons.slice(0, MAX_REASONS),
  };
};

export const calculateMatchScore = (game: IGDBGame, query: QueryParams): number =>
  evaluateMatch(game, query).score;
