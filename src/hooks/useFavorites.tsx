import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { readStorageJson, writeStorageJson } from '@/lib/storage';
import type { GameResult } from '@/models/AppTypes';

const STORAGE_KEY = 'ftg-favorites';

const isGameResultArray = (value: unknown): value is GameResult[] =>
  Array.isArray(value) &&
  value.every(
    (entry) =>
      typeof entry === 'object' &&
      entry !== null &&
      'id' in entry &&
      'title' in entry,
  );

const loadFavorites = (): GameResult[] =>
  readStorageJson(STORAGE_KEY, isGameResultArray, []);

export interface FavoritesContextType {
  favorites: GameResult[];
  addFavorite: (game: GameResult) => void;
  removeFavorite: (gameId: number) => void;
  isFavorite: (gameId: number) => boolean;
  toggleFavorite: (game: GameResult) => void;
}

const FavoritesContext = createContext<FavoritesContextType | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }): ReactNode {
  const [favorites, setFavorites] = useState<GameResult[]>(loadFavorites);

  useEffect(() => {
    writeStorageJson(STORAGE_KEY, favorites);
  }, [favorites]);

  const addFavorite = useCallback((game: GameResult) => {
    setFavorites((prev) => (prev.some((item) => item.id === game.id) ? prev : [...prev, game]));
  }, []);

  const removeFavorite = useCallback((gameId: number) => {
    setFavorites((prev) => prev.filter((item) => item.id !== gameId));
  }, []);

  const isFavorite = useCallback(
    (gameId: number) => favorites.some((item) => item.id === gameId),
    [favorites],
  );

  const toggleFavorite = useCallback(
    (game: GameResult) => {
      if (isFavorite(game.id)) {
        removeFavorite(game.id);
      } else {
        addFavorite(game);
      }
    },
    [isFavorite, removeFavorite, addFavorite],
  );

  return (
    <FavoritesContext.Provider
      value={{ favorites, addFavorite, removeFavorite, isFavorite, toggleFavorite }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextType {
  const context = useContext(FavoritesContext);
  if (context === null) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
}
