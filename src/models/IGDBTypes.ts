import type { MatchReason } from './MatchReason.js';

export interface IGDBNamedItem {
  id: number;
  name: string;
}

export interface IGDBImage {
  id?: number;
  url: string;
}

export interface IGDBCompany {
  id: number;
  developer: boolean;
  publisher: boolean;
  porting: boolean;
  supporting: boolean;
  company?: IGDBNamedItem;
}

export interface IGDBAgeRating {
  id: number;
  organization: number;
  rating_category: number;
}

export interface IGDBVideo {
  id?: number;
  video_id: string;
  name?: string;
}

export interface IGDBSimilarGame {
  id: number;
  name: string;
  cover?: IGDBImage;
  first_release_date?: number;
}

export interface IGDBGame {
  id: number;
  name: string;
  summary?: string;
  storyline?: string;
  first_release_date?: number;
  category?: number;
  status?: number;
  total_rating?: number;
  cover?: IGDBImage;
  screenshots?: IGDBImage[];
  platforms?: IGDBNamedItem[];
  genres?: IGDBNamedItem[];
  themes?: IGDBNamedItem[];
  game_modes?: IGDBNamedItem[];
  player_perspectives?: IGDBNamedItem[];
  keywords?: IGDBNamedItem[];
  involved_companies?: IGDBCompany[];
  age_ratings?: IGDBAgeRating[];
  alternative_names?: IGDBNamedItem[];
  videos?: IGDBVideo[];
  similar_games?: IGDBSimilarGame[];
}

export interface ScoredIGDBGame extends IGDBGame {
  match_score: number;
  match_reasons?: MatchReason[];
}
