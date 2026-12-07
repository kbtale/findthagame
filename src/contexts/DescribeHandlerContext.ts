import { createContext } from 'react';
import type { FiltersResponse, SearchFilters } from '@/models/SearchFilters';

export interface DescribeHandlers {
  describe: (result: FiltersResponse) => void;
  search: (filters: SearchFilters, search: string) => void;
}

export const DescribeHandlerContext = createContext<DescribeHandlers | null>(null);
