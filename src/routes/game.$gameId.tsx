import { createFileRoute } from '@tanstack/react-router';
import { fetchGameById } from '@/api/client';
import i18n from '@/config/i18n';
import { GameDetailPage, type GameLoaderData } from '@/features/dashboard/GameDetailPage';
import { selectSelectedGame } from '@/store/slices/resultsSlice';
import { store } from '@/store/store';

const parseRouteGameId = (rawId: string): number | null => {
  if (!/^\d+$/.test(rawId)) {
    return null;
  }
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

const loadGameDetail = async (rawId: string): Promise<GameLoaderData> => {
  const gameId = parseRouteGameId(rawId);
  if (gameId === null) {
    return { status: 'error', error: i18n.t('errors.gameNotFoundDesc') };
  }

  try {
    const state = store.getState();
    const selected = selectSelectedGame(state.results);
    const cached =
      state.results.items.find((item) => item.id === gameId) ??
      (selected?.id === gameId ? selected : undefined);

    if (cached !== undefined) {
      return { status: 'ready', game: cached };
    }

    const fetched = await fetchGameById(gameId);
    return { status: 'ready', game: fetched };
  } catch (err) {
    return {
      status: 'error',
      error: err instanceof Error ? err.message : i18n.t('errors.failedToLoad'),
    };
  }
};

export const Route = createFileRoute('/game/$gameId')({
  loader: async ({ params }) => await loadGameDetail(params.gameId),
  component: GameDetailPage,
});
