import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { FilterState } from '@/models/AppTypes';

const initialState: FilterState = {
  search: '',
  platformIds: [],
  yearRange: [1970, 2026],
  genreIds: [],
  themeIds: [],
  gameModeId: null,
  perspectiveId: null,
  categoryId: null,
  statusId: null,
  developerName: '',
  minRating: null,
  ageRatingOrg: null,
  ageRatingValue: null,
};

export const detectiveSlice = createSlice({
  name: 'detective',
  initialState,
  reducers: {
    setSearch: (state, action: PayloadAction<string>) => {
      state.search = action.payload;
    },
    setPlatformIds: (state, action: PayloadAction<number[]>) => {
      state.platformIds = action.payload;
    },
    setYearRange: (state, action: PayloadAction<[number, number]>) => {
      state.yearRange = action.payload;
    },
    toggleGenreId: (state, action: PayloadAction<number>) => {
      const id = action.payload;
      if (state.genreIds.includes(id)) {
        state.genreIds = state.genreIds.filter((genreId) => genreId !== id);
      } else {
        state.genreIds.push(id);
      }
    },
    toggleThemeId: (state, action: PayloadAction<number>) => {
      const id = action.payload;
      if (state.themeIds.includes(id)) {
        state.themeIds = state.themeIds.filter((themeId) => themeId !== id);
      } else {
        state.themeIds.push(id);
      }
    },
    setGameModeId: (state, action: PayloadAction<number | null>) => {
      state.gameModeId = action.payload;
    },
    setPerspectiveId: (state, action: PayloadAction<number | null>) => {
      state.perspectiveId = action.payload;
    },
    setCategoryId: (state, action: PayloadAction<number | null>) => {
      state.categoryId = action.payload;
    },
    setStatusId: (state, action: PayloadAction<number | null>) => {
      state.statusId = action.payload;
    },
    setDeveloperId: (state, action: PayloadAction<string>) => {
      state.developerName = action.payload;
    },
    setMinRating: (state, action: PayloadAction<number | null>) => {
      state.minRating = action.payload;
    },
    setAgeRatingOrg: (state, action: PayloadAction<number | null>) => {
      state.ageRatingOrg = action.payload;
    },
    setAgeRatingValue: (state, action: PayloadAction<number | null>) => {
      state.ageRatingValue = action.payload;
    },
    setAllFilters: (_state, action: PayloadAction<FilterState>) => action.payload,
    setGenreIds: (state, action: PayloadAction<number[]>) => {
      state.genreIds = action.payload;
    },
    setThemeIds: (state, action: PayloadAction<number[]>) => {
      state.themeIds = action.payload;
    },
    resetFilters: () => initialState,
  },
});

export const {
  setSearch,
  setPlatformIds,
  setYearRange,
  toggleGenreId,
  toggleThemeId,
  setGenreIds,
  setThemeIds,
  setGameModeId,
  setPerspectiveId,
  setCategoryId,
  setStatusId,
  setDeveloperId,
  setMinRating,
  setAgeRatingOrg,
  setAgeRatingValue,
  setAllFilters,
  resetFilters,
} = detectiveSlice.actions;

export default detectiveSlice.reducer;
