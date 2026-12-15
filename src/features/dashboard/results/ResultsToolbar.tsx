import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Image, LayoutGrid, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DescribeGame } from '@/features/dashboard/DescribeGame';
import {
  parseSortOption,
  SORT_OPTIONS,
  type ResultsViewMode,
  type SortOption,
} from '@/lib/sortGames';
import type { FiltersResponse, SearchFilters } from '@/models/SearchFilters';
import type { RootState } from '@/store/store';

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
  const currentFilters = useSelector((state: RootState) => state.detective);

  return (
    <div className="flex flex-wrap gap-2">
      {describeHandler !== null && describeHandler !== undefined && (
        <div className="w-full md:order-2 md:mr-auto md:w-auto">
          <DescribeGame
            onDescribed={describeHandler}
            onSearch={onSearchFilters}
            compact
            mode="refine"
            currentFilters={currentFilters}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2 items-center w-full justify-end md:ml-auto md:w-auto md:order-3">
        <Select
          value={sortBy}
          onValueChange={(value) => onSortByChange?.(parseSortOption(value))}
        >
          <SelectTrigger className="h-9 w-[170px] md:w-[210px] bg-secondary-background text-foreground shadow-shadow hover:translate-x-boxShadowX hover:translate-y-boxShadowY hover:shadow-none transition-all cursor-pointer">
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

        <Button
          variant={viewMode === 'card' ? 'default' : 'neutral'}
          size="sm"
          className="hover:translate-x-0 hover:translate-y-0"
          onClick={() => onViewModeChange?.('card')}
        >
          <LayoutGrid className="h-4 w-4" />
          <span className="hidden sm:inline">{t('results.cardView')}</span>
        </Button>
        <Button
          variant={viewMode === 'screenshots' ? 'default' : 'neutral'}
          size="sm"
          className="hover:translate-x-0 hover:translate-y-0"
          onClick={() => onViewModeChange?.('screenshots')}
        >
          <Image className="h-4 w-4" />
          <span className="hidden sm:inline">{t('results.screenshotsView')}</span>
        </Button>
        <Button
          variant={viewMode === 'list' ? 'default' : 'neutral'}
          size="sm"
          className="hover:translate-x-0 hover:translate-y-0"
          onClick={() => onViewModeChange?.('list')}
        >
          <List className="h-4 w-4" />
          <span className="hidden sm:inline">{t('results.listView')}</span>
        </Button>
      </div>
    </div>
  );
};
