import { describe, expect, it } from 'vitest';
import type { GameResult } from '@/models/AppTypes';
import resultsReducer, {
  clearSelection,
  resetResults,
  selectExternalGame,
  selectGame,
  selectNext,
  selectPrevious,
  selectSelectedGame,
  selectSelectedResultIndex,
  setError,
  setLoading,
  setResults,
  setSortBy,
  updateGameTranslation,
} from '../resultsSlice';

const makeGame = (overrides: Partial<GameResult> & { id: number; title: string }): GameResult => ({
  ageRatings: [],
  alternativeNames: [],
  category: 0,
  companies: [],
  gameModes: [],
  genres: [],
  keywords: [],
  matchScore: 1,
  perspectives: [],
  platforms: [],
  screenshots: [],
  themes: [],
  ...overrides,
});

describe('resultsSlice', () => {
  const origin = { x: 10, y: 20, width: 100, height: 150 };

  it('transitions cleanly through loading, success, error, and idle states', () => {
    const initial = resultsReducer(undefined, { type: '@@INIT' });
    expect(initial.request).toEqual({ status: 'idle' });
    expect(initial.selection).toEqual({ kind: 'none' });

    const loading = resultsReducer(initial, setLoading());
    expect(loading.request).toEqual({ status: 'loading' });

    const errored = resultsReducer(loading, setError('Rate limit exceeded'));
    expect(errored.request).toEqual({ status: 'error', error: 'Rate limit exceeded' });
    expect(errored.items).toEqual([]);

    const reset = resultsReducer(errored, resetResults());
    expect(reset.request).toEqual({ status: 'idle' });
  });

  it('sorts games and updates selected result index without losing selection', () => {
    const games = [
      makeGame({ id: 1, title: 'Zelda', matchScore: 2, year: 1998, rating: 95 }),
      makeGame({ id: 2, title: 'Mario', matchScore: 5, year: 1996, rating: 92 }),
      makeGame({ id: 3, title: 'Halo', matchScore: 3, year: 2001, rating: 90 }),
    ];

    let state = resultsReducer(undefined, setResults(games));
    expect(state.items.map((g) => g.title)).toEqual(['Mario', 'Halo', 'Zelda']);

    state = resultsReducer(state, selectGame({ index: 0, origin }));
    expect(selectSelectedGame(state)?.title).toBe('Mario');
    expect(selectSelectedResultIndex(state)).toBe(0);

    state = resultsReducer(state, setSortBy('nameAsc'));
    expect(state.items.map((g) => g.title)).toEqual(['Halo', 'Mario', 'Zelda']);
    expect(selectSelectedGame(state)?.title).toBe('Mario');
    expect(selectSelectedResultIndex(state)).toBe(1);

    state = resultsReducer(state, selectNext());
    expect(selectSelectedGame(state)?.title).toBe('Zelda');

    state = resultsReducer(state, selectPrevious());
    expect(selectSelectedGame(state)?.title).toBe('Mario');

    state = resultsReducer(state, clearSelection());
    expect(state.selection).toEqual({ kind: 'none' });
  });

  it('tracks external selections and caches translations on both list item and selection', () => {
    const game = makeGame({ id: 7, title: 'Chrono Trigger', matchScore: 4 });
    let state = resultsReducer(undefined, setResults([game]));
    state = resultsReducer(state, selectExternalGame({ game, origin }));
    expect(state.selection.kind).toBe('external');
    expect(selectSelectedResultIndex(state)).toBeNull();

    state = resultsReducer(
      state,
      updateGameTranslation({ gameId: 7, lang: 'es', summary: 'Resumen', storyline: 'Historia' }),
    );
    expect(state.items[0]?.translations?.es).toEqual({ summary: 'Resumen', storyline: 'Historia' });
    expect(selectSelectedGame(state)?.translations?.es).toEqual({
      summary: 'Resumen',
      storyline: 'Historia',
    });
  });
});
