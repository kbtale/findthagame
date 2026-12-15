import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { IGDBGame } from '../src/models/IGDBTypes.js';
import { handlePreflightAndMethod, parsePositiveIntId } from './_utils/http.js';
import {
  executeIgdbQuery,
  fetchScreenshotsByGameIds,
  IGDB_GAME_DETAIL_FIELDS,
} from './_utils/igdbClient.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflightAndMethod(req, res, 'GET')) {
    return;
  }

  const gameId = parsePositiveIntId(req.query.id);
  if (gameId === null) {
    res.status(400).json({ error: 'Invalid game id' });
    return;
  }

  try {
    const query = `fields ${IGDB_GAME_DETAIL_FIELDS}; where id = ${gameId};`;
    const games = await executeIgdbQuery<IGDBGame[]>('games', query);
    const game = games[0];

    if (game === undefined) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }

    const screenshotsByGame = await fetchScreenshotsByGameIds([gameId], 10);
    const enrichedGame: IGDBGame = {
      ...game,
      screenshots: screenshotsByGame.get(gameId) ?? [],
    };

    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.status(200).json(enrichedGame);
  } catch (error) {
    console.error('Game endpoint error:', error);
    res.status(500).json({ error: 'Failed to fetch game details' });
  }
}
