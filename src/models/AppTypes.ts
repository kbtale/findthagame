import type { MatchReason } from './MatchReason';

export interface GameTranslation {
  summary?: string | undefined;
  storyline?: string | undefined;
}

export interface GameAgeRating {
  id: number;
  category: number;
  rating: number;
}

export interface GameVideo {
  videoId: string;
  name: string;
}

export interface SimilarGameSummary {
  id: number;
  title: string;
  coverUrl?: string | undefined;
  year?: number | undefined;
}

export interface GameResult {
  id: number;
  title: string;
  ageRatings: GameAgeRating[];
  alternativeNames: string[];
  category: number;
  companies: string[];
  coverUrl?: string | undefined;
  firstReleaseDate?: string | undefined;
  gameModes: string[];
  genres: string[];
  keywords: string[];
  matchScore: number;
  matchReasons?: MatchReason[] | undefined;
  perspectives: string[];
  platforms: string[];
  rating?: number | undefined;
  screenshots: string[];
  status?: number | undefined;
  storyline?: string | undefined;
  summary?: string | undefined;
  themes: string[];
  year?: number | undefined;
  translations?: Record<string, GameTranslation> | undefined;
  videos?: GameVideo[] | undefined;
  similarGames?: SimilarGameSummary[] | undefined;
}

export interface FilterState {
  search: string;
  platformIds: number[];
  yearRange: [number, number];
  genreIds: number[];
  themeIds: number[];
  gameModeId: number | null;
  perspectiveId: number | null;
  categoryId: number | null;
  statusId: number | null;
  developerName: string;
  minRating: number | null;
  ageRatingOrg: number | null;
  ageRatingValue: number | null;
}
