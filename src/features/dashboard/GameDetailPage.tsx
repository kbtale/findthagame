import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useLoaderData, useNavigate } from '@tanstack/react-router';
import { GameDetail } from '@/features/dashboard/GameDetail';
import { useFavorites } from '@/hooks/useFavorites';
import type { GameResult } from '@/models/AppTypes';
import {
  clearSelection,
  selectNext,
  selectPrevious,
  selectSelectedResultIndex,
} from '@/store/slices/resultsSlice';
import type { RootState } from '@/store/store';

export type GameLoaderData =
  | { status: 'ready'; game: GameResult }
  | { status: 'error'; error: string };

export const GameDetailPage = (): ReactNode => {
  const loaderData = useLoaderData({ from: '/game/$gameId' });
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const results = useSelector((state: RootState) => state.results.items);
  const selectedIndex = useSelector((state: RootState) => selectSelectedResultIndex(state.results));
  const [isExiting, setIsExiting] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();

  const handleBack = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      dispatch(clearSelection());
      setIsExiting(false);
      window.history.back();
    }, 300);
  }, [dispatch]);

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
      <div className="flex flex-col items-center justify-center py-20 px-8 text-center space-y-4">
        <h2 className="text-2xl font-heading text-destructive">{t('errors.gameNotFound')}</h2>
        <p className="text-sm font-base opacity-70">
          {loaderData.error || t('errors.gameNotFoundDesc')}
        </p>
        <button
          onClick={() => void navigate({ to: '/' })}
          className="px-4 py-2 bg-main text-main-foreground rounded-base border-2 border-border font-heading hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all shadow-shadow"
        >
          {t('errors.backToSearch')}
        </button>
      </div>
    );
  }

  const { game } = loaderData;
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
