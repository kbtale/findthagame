import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useCanGoBack, useLoaderData, useNavigate } from '@tanstack/react-router';
import { GameDetail } from '@/features/dashboard/GameDetail';
import { useFavorites } from '@/hooks/useFavorites';
import { shouldUseHistoryBack } from '@/lib/gameDetailHelpers';
import type { GameResult } from '@/models/AppTypes';
import {
  clearSelection,
  selectNext,
  selectPrevious,
  selectSelectedGame,
  selectSelectedResultIndex,
} from '@/store/slices/resultsSlice';
import type { RootState } from '@/store/store';

export type GameLoaderData =
  | { status: 'ready'; game: GameResult }
  | { status: 'error'; error: string };

const GameNotFoundState = ({
  error,
  onBackHome,
}: {
  error: string;
  onBackHome: () => void;
}): ReactNode => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center space-y-4">
      <h2 className="text-2xl font-heading text-destructive">{t('errors.gameNotFound')}</h2>
      <p className="text-sm font-base opacity-70">{error || t('errors.gameNotFoundDesc')}</p>
      <button
        onClick={onBackHome}
        className="px-4 py-2 bg-main text-main-foreground rounded-base border-2 border-border font-heading hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all shadow-shadow"
      >
        {t('errors.backToSearch')}
      </button>
    </div>
  );
};

export const GameDetailPage = (): ReactNode => {
  const loaderData = useLoaderData({ from: '/game/$gameId' });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const canGoBack = useCanGoBack();

  const results = useSelector((state: RootState) => state.results.items);
  const selectedGame = useSelector((state: RootState) => selectSelectedGame(state.results));
  const selectedIndex = useSelector((state: RootState) => selectSelectedResultIndex(state.results));
  const [isExiting, setIsExiting] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();

  const handleBack = useCallback(() => {
    const useHistoryBack = shouldUseHistoryBack({
      hasInAppState: canGoBack || selectedIndex !== null || selectedGame !== null || results.length > 0,
      historyLength: window.history.length,
      referrer: document.referrer,
      currentOrigin: window.location.origin,
    });
    setIsExiting(true);
    setTimeout(() => {
      dispatch(clearSelection());
      setIsExiting(false);
      if (useHistoryBack) {
        window.history.back();
      } else {
        void navigate({ to: '/' });
      }
    }, 300);
  }, [canGoBack, dispatch, navigate, results.length, selectedGame, selectedIndex]);

  const handlePrev = useCallback(() => {
    if (selectedIndex === null || selectedIndex <= 0) return;
    const prevGame = results[selectedIndex - 1];
    if (prevGame !== undefined) {
      dispatch(selectPrevious());
      void navigate({
        to: '/game/$gameId',
        params: { gameId: prevGame.id.toString() },
        replace: true,
      });
    }
  }, [dispatch, selectedIndex, results, navigate]);

  const handleNext = useCallback(() => {
    if (selectedIndex === null || selectedIndex >= results.length - 1) return;
    const nextGame = results[selectedIndex + 1];
    if (nextGame !== undefined) {
      dispatch(selectNext());
      void navigate({
        to: '/game/$gameId',
        params: { gameId: nextGame.id.toString() },
        replace: true,
      });
    }
  }, [dispatch, selectedIndex, results, navigate]);

  if (loaderData.status === 'error') {
    return (
      <GameNotFoundState
        error={loaderData.error}
        onBackHome={() => void navigate({ to: '/' })}
      />
    );
  }

  const loadedGame = loaderData.game;
  const game =
    results.find((item) => item.id === loadedGame.id) ??
    (selectedGame?.id === loadedGame.id ? selectedGame : undefined) ??
    loadedGame;
  const hasPrev = selectedIndex !== null && selectedIndex > 0;
  const hasNext = selectedIndex !== null && selectedIndex < results.length - 1;

  return (
    <div
      className={`px-4 md:px-6 py-6 overflow-y-auto h-full w-full ${isExiting ? 'animate-slide-out-right' : 'animate-slide-in-right'}`}
    >
      <GameDetail
        game={game}
        onBack={handleBack}
        onPrev={handlePrev}
        onNext={handleNext}
        hasPrev={hasPrev}
        hasNext={hasNext}
        isFavorite={isFavorite(game.id)}
        onToggleFavorite={() => toggleFavorite(game)}
      />
    </div>
  );
};
