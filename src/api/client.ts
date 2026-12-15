import { env } from '@/config/env';
import i18n from '@/config/i18n';
import type { FilterState, GameResult, GameVideo, SimilarGameSummary } from '@/models/AppTypes';
import type {
  IGDBCompany,
  IGDBGame,
  IGDBNamedItem,
  IGDBSimilarGame,
  IGDBVideo,
  ScoredIGDBGame,
} from '@/models/IGDBTypes';
import type { MatchReason } from '@/models/MatchReason';
import type { FiltersResponse } from '@/models/SearchFilters';

const REQUEST_TIMEOUT_MS = 30_000;

export class ApiError extends Error {
  public readonly status: number;

  public constructor(message: string, status: number, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ApiError';
    this.status = status;
  }
}

const buildJsonHeaders = (extraHeaders?: HeadersInit): Headers => {
  const headers = new Headers(extraHeaders);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return headers;
};

const requestJson = async <T>(path: string, init?: RequestInit): Promise<T> => {
  try {
    const response = await fetch(`${env.API_URL}${path}`, {
      ...init,
      headers: buildJsonHeaders(init?.headers),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new ApiError('Rate limit exceeded. Please wait a moment.', 429);
      }
      if (response.status >= 500) {
        throw new ApiError('Server error while loading data.', response.status);
      }
      throw new ApiError(`Request failed with status ${response.status}`, response.status);
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError('Network request failed', 0, { cause: error });
  }
};

const extractNames = (items: readonly IGDBNamedItem[] | undefined): string[] =>
  items?.map((item) => item.name) ?? [];

const formatCompanyLabel = (entry: IGDBCompany): string | null => {
  const companyName = entry.company?.name;
  if (!companyName) {
    return null;
  }
  const roles: string[] = [];
  if (entry.developer) roles.push('Developer');
  if (entry.publisher) roles.push('Publisher');
  if (entry.porting) roles.push('Porting');
  if (entry.supporting) roles.push('Supporting');
  return roles.length > 0 ? `${companyName} (${roles.join(', ')})` : companyName;
};

const extractCompanies = (entries: readonly IGDBCompany[] | undefined): string[] =>
  (entries ?? []).map(formatCompanyLabel).filter((label): label is string => label !== null);

const formatReleaseInfo = (
  timestamp: number | undefined,
): { year: number | undefined; firstReleaseDate: string | undefined } => {
  if (timestamp === undefined) {
    return { year: undefined, firstReleaseDate: undefined };
  }
  const date = new Date(timestamp * 1000);
  return {
    year: date.getFullYear(),
    firstReleaseDate: date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  };
};

const toCoverUrl = (url: string | undefined): string | undefined =>
  url ? `https:${url.replace('t_thumb', 't_cover_big')}` : undefined;

const toScreenshotUrls = (game: IGDBGame): string[] =>
  (game.screenshots ?? []).map((shot) => `https:${shot.url.replace('t_thumb', 't_screenshot_med')}`);

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{6,20}$/;

const toVideos = (videos: readonly IGDBVideo[] | undefined): GameVideo[] | undefined => {
  if (videos === undefined) return undefined;
  return videos
    .filter((item) => YOUTUBE_ID_RE.test(item.video_id))
    .slice(0, 4)
    .map((item) => ({
      videoId: item.video_id,
      name: item.name ?? 'Gameplay Video',
    }));
};

const toSimilarGames = (
  games: readonly IGDBSimilarGame[] | undefined,
): SimilarGameSummary[] | undefined => {
  if (games === undefined) return undefined;
  return games.slice(0, 8).map((item) => ({
    id: item.id,
    title: item.name,
    coverUrl: toCoverUrl(item.cover?.url),
    year:
      item.first_release_date !== undefined
        ? new Date(item.first_release_date * 1000).getFullYear()
        : undefined,
  }));
};

const toAgeRatings = (game: IGDBGame): GameResult['ageRatings'] =>
  (game.age_ratings ?? []).map((item) => ({
    id: item.id,
    category: item.organization,
    rating: item.rating_category,
  }));

export const mapIGDBGameToGameResult = (
  game: IGDBGame & { match_score?: number | undefined; match_reasons?: MatchReason[] | undefined },
): GameResult => {
  const { year, firstReleaseDate } = formatReleaseInfo(game.first_release_date);

  return {
    id: game.id,
    title: game.name,
    ageRatings: toAgeRatings(game),
    alternativeNames: extractNames(game.alternative_names),
    category: game.category ?? 0,
    companies: extractCompanies(game.involved_companies),
    coverUrl: toCoverUrl(game.cover?.url),
    firstReleaseDate,
    gameModes: extractNames(game.game_modes),
    genres: extractNames(game.genres),
    keywords: extractNames(game.keywords),
    matchScore: game.match_score ?? 0,
    matchReasons: game.match_reasons ?? [],
    perspectives: extractNames(game.player_perspectives),
    platforms: extractNames(game.platforms),
    rating: game.total_rating !== undefined ? Math.round(game.total_rating) : undefined,
    screenshots: toScreenshotUrls(game),
    status: game.status ?? 0,
    storyline: game.storyline,
    summary: game.summary,
    themes: extractNames(game.themes),
    year,
    videos: toVideos(game.videos),
    similarGames: toSimilarGames(game.similar_games),
  };
};

export const searchGames = async (filters: FilterState): Promise<GameResult[]> => {
  const data = await requestJson<ScoredIGDBGame[]>('/search', {
    method: 'POST',
    body: JSON.stringify({
      ...filters,
      uiLanguage: i18n.language || 'en',
    }),
  });
  return data.map(mapIGDBGameToGameResult);
};

export const fetchGameById = async (id: number): Promise<GameResult> => {
  const data = await requestJson<IGDBGame>(`/game?id=${id}`, {
    method: 'GET',
  });
  return mapIGDBGameToGameResult(data);
};

export const findFilters = async (
  description: string,
  currentFilters?: FilterState,
): Promise<FiltersResponse> =>
  await requestJson<FiltersResponse>('/filters', {
    method: 'POST',
    body: JSON.stringify({
      description,
      uiLanguage: i18n.language || 'en',
      ...(currentFilters !== undefined ? { currentFilters } : {}),
    }),
  });

export const translateGameText = async (text: string, targetLang: string): Promise<string> => {
  const data = await requestJson<{ translatedText?: string }>('/translate', {
    method: 'POST',
    body: JSON.stringify({ text, targetLang }),
  });
  return data.translatedText ?? '';
};
