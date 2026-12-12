import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { IGDBGame, ScoredIGDBGame } from '../src/models/IGDBTypes.js';
import { parseSearchRequest } from './_utils/filterCatalog.js';
import { handlePreflightAndMethod } from './_utils/http.js';
import { executeIgdbQuery, fetchScreenshotsByGameIds } from './_utils/igdbClient.js';
import { buildIgdbQuery, type QueryParams } from './_utils/queryBuilder.js';
import { evaluateMatch } from './_utils/scoring.js';
import { needsTranslation, translateToEnglish } from './_utils/translateSearch.js';

interface MultiQueryResultItem {
  name: string;
  result?: IGDBGame[];
}

const mergeMultiQueryResults = (rows: readonly MultiQueryResultItem[]): IGDBGame[] => {
  const strictResults = rows.find((item) => item.name === 'Strict')?.result ?? [];
  const broadResults = rows.find((item) => item.name === 'Broad')?.result ?? [];
  const deduped = new Map<number, IGDBGame>();

  for (const game of strictResults) {
    deduped.set(game.id, game);
  }
  for (const game of broadResults) {
    if (!deduped.has(game.id)) {
      deduped.set(game.id, game);
    }
  }

  return [...deduped.values()];
};

const fetchMatchingGames = async (queryString: string): Promise<IGDBGame[]> => {
  if (queryString.includes('query games')) {
    const raw = await executeIgdbQuery<MultiQueryResultItem[]>('multiquery', queryString);
    return Array.isArray(raw) ? mergeMultiQueryResults(raw) : [];
  }
  const raw = await executeIgdbQuery<IGDBGame[]>('games', queryString);
  return Array.isArray(raw) ? raw : [];
};

const scoreAndRankGames = (games: readonly IGDBGame[], params: QueryParams): ScoredIGDBGame[] => {
  const scored: ScoredIGDBGame[] = games.map((game) => {
    const { score, reasons } = evaluateMatch(game, params);
    return {
      ...game,
      match_score: score,
      match_reasons: reasons,
    };
  });

  scored.sort((a, b) => {
    const scoreDiff = b.match_score - a.match_score;
    if (scoreDiff !== 0) {
      return scoreDiff;
    }
    return (b.total_rating ?? 0) - (a.total_rating ?? 0);
  });

  return scored.slice(0, 200);
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflightAndMethod(req, res, 'POST')) {
    return;
  }

  const parsed = parseSearchRequest(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const { uiLanguage } = parsed.value;
    const queryParams: QueryParams = { ...parsed.value.queryParams };

    if (queryParams.search && needsTranslation(queryParams.search, uiLanguage)) {
      queryParams.search = await translateToEnglish(queryParams.search);
    }

    const igdbQuery = buildIgdbQuery(queryParams);
    const rawGames = await fetchMatchingGames(igdbQuery);
    const topResults = scoreAndRankGames(rawGames, queryParams);

    const screenshotsByGame = await fetchScreenshotsByGameIds(topResults.map((game) => game.id));
    const enrichedResults = topResults.map((game) => ({
      ...game,
      screenshots: screenshotsByGame.get(game.id) ?? [],
    }));

    res.status(200).json(enrichedResults);
  } catch (error) {
    console.error('Search endpoint error:', error);
    res.status(500).json({ error: 'Failed to fetch games' });
  }
}
