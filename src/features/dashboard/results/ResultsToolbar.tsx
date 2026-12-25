import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, LayoutGrid, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RefineSearch } from '@/features/dashboard/DescribeGame';
import {
  parseSortOption,
  SORT_OPTIONS,
  type ResultsViewMode,
  type SortOption,
} from '@/lib/sortGames';
import type { FiltersResponse, SearchFilters } from '@/models/SearchFilters';

const VIEWS = [
  { mode: 'card', icon: LayoutGrid, label: 'results.cardView' },
  { mode: 'screenshots', icon: Image, label: 'results.screenshotsView' },
  { mode: 'list', icon: List, label: 'results.listView' },
] as const;

interface ResultsToolbarProps {
  viewMode: ResultsViewMode;
  onViewModeChange?: ((mode: ResultsViewMode) => void) | undefined;
  sortBy: SortOption;
  onSortByChange?: ((sortBy: SortOption) => void) | undefined;
  describeHandler?: ((result: FiltersResponse) => void) | null | undefined;
  onSearchFilters?: ((filters: SearchFilters, search: string) => void) | undefined;
}

export const ResultsToolbar = ({
  viewMode,
  onViewModeChange,
  sortBy,
  onSortByChange,
  describeHandler,
  onSearchFilters,
}: ResultsToolbarProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap gap-2">
      {describeHandler !== null && describeHandler !== undefined && (
        <div className="w-full md:order-2 md:mr-auto md:w-auto">
          <RefineSearch onDescribed={describeHandler} onSearch={onSearchFilters} />
        </div>
      )}

      <div className="flex flex-wrap gap-2 items-center w-full justify-end md:ml-auto md:w-auto md:order-3">
        <Select
          value={sortBy}
          onValueChange={(value) => onSortByChange?.(parseSortOption(value))}
        >
          <SelectTrigger
            aria-label={t('sorting.title')}
            className="h-9 min-w-0 flex-1 max-sm:px-2 sm:flex-none sm:w-[170px] md:w-[210px] bg-secondary-background text-foreground shadow-shadow hover:translate-x-boxShadowX hover:translate-y-boxShadowY hover:shadow-none transition-all cursor-pointer"
          >
            <SelectValue placeholder={t('sorting.title')} />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option} value={option}>
                {t(`sorting.${option}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {VIEWS.map(({ mode, icon: Icon, label }) => (
          <Button
            key={mode}
            aria-label={t(label)}
            aria-pressed={viewMode === mode}
            variant={viewMode === mode ? 'default' : 'neutral'}
            size="sm"
            className="max-[360px]:px-2 hover:translate-x-0 hover:translate-y-0"
            onClick={() => onViewModeChange?.(mode)}
          >
            <Icon />
            <span className="hidden sm:inline">{t(label)}</span>
          </Button>
        ))}
      </div>
    </div>
  );
};
