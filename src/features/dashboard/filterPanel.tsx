import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ClassificationSection } from '@/features/dashboard/filters/ClassificationSection';
import { CoreSpecsSection } from '@/features/dashboard/filters/CoreSpecsSection';
import { FilterSectionHeader } from '@/features/dashboard/filters/FilterSectionHeader';
import { MetricsSection } from '@/features/dashboard/filters/MetricsSection';
import type { FilterState } from '@/models/AppTypes';
import { resetFilters, setYearRange } from '@/store/slices/detectiveSlice';
import type { RootState } from '@/store/store';

interface FilterPanelProps {
  onSearch: (filters: FilterState) => void;
  onClearAll?: () => void;
  isLoading?: boolean;
  searchTerm?: string;
}

const TimelineSection = ({
  yearRange,
  onChange,
  onReset,
}: {
  yearRange: [number, number];
  onChange: (values: number[]) => void;
  onReset: () => void;
}): ReactNode => {
  const { t } = useTranslation();

  return (
    <section className="space-y-4">
      <FilterSectionHeader indexLabel="02" title={t('filters.timeline')} onReset={onReset} />
      <div className="space-y-4 px-1">
        <div className="flex justify-between items-center">
          <span className="text-xs font-heading uppercase">{t('filters.releaseWindow')}</span>
          <div className="flex gap-1">
            <span className="bg-foreground text-background text-xs font-heading px-1 py-0.5 rounded-[2px]">
              {yearRange[0]}
            </span>
            <span className="text-foreground font-heading">-</span>
            <span className="bg-foreground text-background text-xs font-heading px-1 py-0.5 rounded-[2px]">
              {yearRange[1]}
            </span>
          </div>
        </div>
        <Slider
          value={yearRange}
          onValueChange={onChange}
          min={1970}
          max={2026}
          step={1}
          className="cursor-pointer"
        />
      </div>
    </section>
  );
};

export const FilterPanel = ({
  onSearch,
  onClearAll,
  isLoading = false,
  searchTerm = '',
}: FilterPanelProps): ReactNode => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [showNoKeywordsDialog, setShowNoKeywordsDialog] = useState(false);
  const filters = useSelector((state: RootState) => state.detective);

  const handleSearchClick = () => {
    if (searchTerm.trim().length === 0) {
      setShowNoKeywordsDialog(true);
    } else {
      onSearch(filters);
    }
  };

  const handleConfirmSearch = () => {
    setShowNoKeywordsDialog(false);
    onSearch(filters);
  };

  const handleClearAll = () => {
    dispatch(resetFilters());
    onClearAll?.();
  };

  const handleYearRangeChange = (values: number[]) => {
    dispatch(setYearRange([values[0] ?? 1970, values[1] ?? 2026]));
  };

  return (
    <TooltipProvider>
      <div className="space-y-8 pb-20 lg:pb-0 font-base text-foreground">
        <CoreSpecsSection filters={filters} />
        <TimelineSection
          yearRange={filters.yearRange}
          onChange={handleYearRangeChange}
          onReset={() => dispatch(setYearRange([1970, 2026]))}
        />
        <ClassificationSection filters={filters} />
        <MetricsSection filters={filters} />

        <div className="space-y-3">
          <Button
            onClick={handleSearchClick}
            disabled={isLoading}
            className="w-full h-12 text-lg font-heading uppercase tracking-widest bg-main text-main-foreground border-2 border-border shadow-shadow hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:translate-x-[4px] active:translate-y-[4px] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-shadow"
          >
            {t('filters.search')}
          </Button>

          <Dialog open={showNoKeywordsDialog} onOpenChange={setShowNoKeywordsDialog}>
            <DialogContent className="max-w-sm [&>button]:hidden">
              <DialogHeader>
                <DialogTitle className="font-heading">{t('filters.noKeywordsTitle')}</DialogTitle>
                <DialogDescription>{t('filters.noKeywordsDescription')}</DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex gap-2 justify-end">
                <Button variant="neutral" onClick={() => setShowNoKeywordsDialog(false)}>
                  {t('filters.cancel')}
                </Button>
                <Button onClick={handleConfirmSearch}>{t('filters.proceed')}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button
            onClick={handleClearAll}
            className="w-full h-10 text-sm font-heading uppercase tracking-widest bg-[var(--chart-3)] text-white border-2 border-border shadow-shadow hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:translate-x-[4px] active:translate-y-[4px] transition-all"
          >
            {t('filters.clearAll')}
          </Button>
        </div>
      </div>
    </TooltipProvider>
  );
};
