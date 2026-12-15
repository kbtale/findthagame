import type { IGDBImage } from '../../src/models/IGDBTypes.js';
import { TokenManager } from './tokenManager.js';

export const IGDB_GAME_FIELDS = [
  'name',
  'summary',
  'storyline',
  'first_release_date',
  'total_rating',
  'category',
  'status',
  'cover.url',
  'platforms.name',
  'genres.name',
  'themes.name',
  'game_modes.name',
  'player_perspectives.name',
  'keywords.name',
  'alternative_names.name',
  'involved_companies.company.name',
  'involved_companies.developer',
  'involved_companies.publisher',
  'involved_companies.porting',
  'involved_companies.supporting',
  'age_ratings.organization',
  'age_ratings.rating_category',
].join(', ');

export const IGDB_GAME_DETAIL_FIELDS = [
  IGDB_GAME_FIELDS,
  'videos.video_id',
  'videos.name',
  'similar_games.id',
  'similar_games.name',
  'similar_games.cover.url',
  'similar_games.first_release_date',
].join(', ');

type IgdbEndpoint = 'games' | 'multiquery' | 'screenshots';

interface RawScreenshotRow {
  game: number;
  url: string;
}

export const executeIgdbQuery = async <T>(endpoint: IgdbEndpoint, query: string): Promise<T> => {
  const token = await TokenManager.getInstance().getToken();
  const clientId = process.env.TWITCH_CLIENT_ID;

  if (!clientId) {
    throw new Error('TWITCH_CLIENT_ID is missing');
  }

  const response = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: 'POST',
    headers: {
      'Client-ID': clientId,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'text/plain',
    },
    body: query,
    signal: AbortSignal.timeout(25_000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`IGDB ${endpoint} responded with ${response.status}: ${errorText}`);
  }

  return (await response.json()) as T;
};

const SCREENSHOT_BATCH_SIZE = 40;

const chunkIds = (ids: readonly number[], size: number): number[][] => {
  const chunks: number[][] = [];
  for (let i = 0; i < ids.length; i += size) {
    chunks.push(ids.slice(i, i + size));
  }
  return chunks;
};

const fetchScreenshotBatch = async (
  batch: readonly number[],
  limit: number,
): Promise<RawScreenshotRow[]> => {
  const whereClause = batch.length === 1 ? `game = ${batch[0]}` : `game = (${batch.join(',')})`;
  const query = `fields game, url; where ${whereClause}; limit ${limit};`;
  try {
    const rows = await executeIgdbQuery<RawScreenshotRow[]>('screenshots', query);
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    console.error('Screenshots batch fetch failed:', error);
    return [];
  }
};

export const fetchScreenshotsByGameIds = async (
  gameIds: readonly number[],
  limit = 500,
): Promise<Map<number, IGDBImage[]>> => {
  const grouped = new Map<number, IGDBImage[]>();
  if (gameIds.length === 0) {
    return grouped;
  }

  const batches = chunkIds(gameIds, SCREENSHOT_BATCH_SIZE);
  const results = await Promise.all(batches.map((batch) => fetchScreenshotBatch(batch, limit)));

  for (const rows of results) {
    for (const row of rows) {
      const existing = grouped.get(row.game);
      if (existing !== undefined) {
        existing.push({ url: row.url });
      } else {
        grouped.set(row.game, [{ url: row.url }]);
      }
    }
  }

  return grouped;
};
