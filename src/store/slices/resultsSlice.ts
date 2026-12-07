import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  parseSortOption,
  sortGameResultsInPlace,
  type SortOption,
} from '@/lib/sortGames';
import { readStorageString, writeStorageString } from '@/lib/storage';
import type { GameResult } from '@/models/AppTypes';

export interface ClickOrigin {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ResultsRequestState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success' }
  | { status: 'error'; error: string };

export type GameSelectionState =
  | { kind: 'none' }
  | { kind: 'result'; index: number; game: GameResult; origin: ClickOrigin | null }
  | { kind: 'external'; game: GameResult; origin: ClickOrigin };

export interface ResultsState {
  items: GameResult[];
  request: ResultsRequestState;
  selection: GameSelectionState;
  currentPage: number;
  sortBy: SortOption;
}

const createInitialState = (): ResultsState => ({
  items: [],
  request: { status: 'idle' },
  selection: { kind: 'none' },
  currentPage: 1,
  sortBy: parseSortOption(readStorageString('sortBy')),
});

const applyTranslation = (
  game: GameResult,
  lang: string,
  summary: string | undefined,
  storyline: string | undefined,
): void => {
  game.translations ??= {};
  game.translations[lang] = { summary, storyline };
};

export const resultsSlice = createSlice({
  name: 'results',
  initialState: createInitialState,
  reducers: {
    setLoading: (state) => {
      state.request = { status: 'loading' };
    },
    setResults: (state, action: PayloadAction<GameResult[]>) => {
      state.request = { status: 'success' };
      state.items = action.payload;
      sortGameResultsInPlace(state.items, state.sortBy);
      state.selection = { kind: 'none' };
      state.currentPage = 1;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.request = { status: 'error', error: action.payload };
      state.items = [];
      state.selection = { kind: 'none' };
      state.currentPage = 1;
    },
    resetResults: (state) => {
      state.request = { status: 'idle' };
      state.items = [];
      state.selection = { kind: 'none' };
      state.currentPage = 1;
    },
    setCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setSortBy: (state, action: PayloadAction<SortOption>) => {
      state.sortBy = action.payload;
      writeStorageString('sortBy', action.payload);
      sortGameResultsInPlace(state.items, action.payload);
      if (state.selection.kind === 'result') {
        const selectedId = state.selection.game.id;
        const nextIndex = state.items.findIndex((item) => item.id === selectedId);
        state.selection =
          nextIndex >= 0
            ? { ...state.selection, index: nextIndex }
            : { kind: 'none' };
      }
    },
    selectGame: (state, action: PayloadAction<{ index: number; origin: ClickOrigin }>) => {
      const game = state.items[action.payload.index];
      if (game !== undefined) {
        state.selection = {
          kind: 'result',
          index: action.payload.index,
          game,
          origin: action.payload.origin,
        };
      }
    },
    selectExternalGame: (
      state,
      action: PayloadAction<{ game: GameResult; origin: ClickOrigin }>,
    ) => {
      state.selection = {
        kind: 'external',
        game: action.payload.game,
        origin: action.payload.origin,
      };
    },
    clearSelection: (state) => {
      state.selection = { kind: 'none' };
    },
    selectNext: (state) => {
      if (state.selection.kind !== 'result') {
        return;
      }
      const nextIndex = state.selection.index + 1;
      const nextGame = state.items[nextIndex];
      if (nextGame !== undefined) {
        state.selection = { kind: 'result', index: nextIndex, game: nextGame, origin: null };
      }
    },
    selectPrevious: (state) => {
      if (state.selection.kind !== 'result' || state.selection.index <= 0) {
        return;
      }
      const prevIndex = state.selection.index - 1;
      const prevGame = state.items[prevIndex];
      if (prevGame !== undefined) {
        state.selection = { kind: 'result', index: prevIndex, game: prevGame, origin: null };
      }
    },
    updateGameTranslation: (
      state,
      action: PayloadAction<{
        gameId: number;
        lang: string;
        summary?: string | undefined;
        storyline?: string | undefined;
      }>,
    ) => {
      const { gameId, lang, summary, storyline } = action.payload;
      const listItem = state.items.find((item) => item.id === gameId);
      if (listItem !== undefined) {
        applyTranslation(listItem, lang, summary, storyline);
      }
      if (state.selection.kind !== 'none' && state.selection.game.id === gameId) {
        applyTranslation(state.selection.game, lang, summary, storyline);
      }
    },
  },
});

export const selectSelectedGame = (state: ResultsState): GameResult | null =>
  state.selection.kind === 'none' ? null : state.selection.game;

export const selectSelectedResultIndex = (state: ResultsState): number | null =>
  state.selection.kind === 'result' ? state.selection.index : null;

export const {
  setLoading,
  setResults,
  setError,
  resetResults,
  setCurrentPage,
  setSortBy,
  selectGame,
  selectExternalGame,
  clearSelection,
  selectNext,
  selectPrevious,
  updateGameTranslation,
} = resultsSlice.actions;

export default resultsSlice.reducer;
