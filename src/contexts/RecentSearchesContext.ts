import { createContext } from 'react';
import type { FilterState } from '@/models/AppTypes';

export interface RecentSearchesContextValue {
  addSearch: (filters: FilterState, resultCount: number) => void;
}

export const RecentSearchesContext = createContext<RecentSearchesContextValue | null>(null);
