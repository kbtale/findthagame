export interface SearchFilters {
  search?: string;
  platformIds?: number[];
  yearRange?: [number, number];
  genreIds?: number[];
  themeIds?: number[];
  gameModeId?: number;
  perspectiveId?: number;
  categoryId?: number;
  statusId?: number;
  developerName?: string;
  minRating?: number;
}

export interface FiltersResponse {
  filters: SearchFilters;
  search: string;
}
