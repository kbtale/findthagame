import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import { Combobox } from '@/components/ui/combobox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { AGE_RATING_ORGANIZATIONS, AGE_RATING_VALUES } from '@/config/constants';
import { FilterSectionHeader } from '@/features/dashboard/filters/FilterSectionHeader';
import type { FilterState } from '@/models/AppTypes';
import {
  setAgeRatingOrg,
  setAgeRatingValue,
  setMinRating,
} from '@/store/slices/detectiveSlice';

const AGE_RATING_ORG_TO_VALUES: Record<number, readonly number[]> = {
  1: [1, 2, 3, 4, 5, 6, 7],
  2: [8, 9, 10, 11, 12],
  3: [13, 14, 15, 16, 17],
  4: [18, 19, 20, 21, 22],
  5: [23, 24, 25, 26, 40, 27],
  6: [28, 29, 30, 31, 32, 33],
  7: [34, 35, 36, 37, 38, 39],
};

interface MetricsSectionProps {
  filters: FilterState;
}

export const MetricsSection = ({ filters }: MetricsSectionProps): ReactNode => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const allowedRatingIds =
    filters.ageRatingOrg !== null ? (AGE_RATING_ORG_TO_VALUES[filters.ageRatingOrg] ?? []) : [];
  const filteredAgeRatingValues = AGE_RATING_VALUES.filter((rating) =>
    allowedRatingIds.includes(rating.id),
  );

  const handleResetMetrics = () => {
    dispatch(setMinRating(null));
    dispatch(setAgeRatingOrg(null));
    dispatch(setAgeRatingValue(null));
  };

  return (
    <section className="space-y-4">
      <FilterSectionHeader
        indexLabel="04"
        title={t('filters.metrics')}
        onReset={handleResetMetrics}
      />

      <div className="space-y-3 px-1">
        <div className="flex justify-between items-center">
          <Label className="text-xs uppercase font-heading">{t('filters.minScore')}</Label>
          <span className="bg-foreground text-background text-xs font-heading px-1 py-0.5 rounded-[2px]">
            {((filters.minRating ?? 0) / 10).toFixed(1)} ★
          </span>
        </div>
        <Slider
          value={[filters.minRating ?? 0]}
          onValueChange={(val) => dispatch(setMinRating(val[0] ?? 0))}
          min={0}
          max={100}
          step={5}
        />
      </div>

      <div className="grid grid-cols-1 min-[395px]:grid-cols-[1fr_2fr] gap-3 mt-4">
        <div className="space-y-1.5">
          <Label className="text-xs uppercase font-heading">{t('filters.ratingOrg')}</Label>
          <Combobox
            options={AGE_RATING_ORGANIZATIONS.map((org) => ({
              value: org.id.toString(),
              label: org.name,
            }))}
            value={filters.ageRatingOrg?.toString() ?? null}
            onValueChange={(val) => dispatch(setAgeRatingOrg(val ? Number(val) : null))}
            placeholder={t('filters.orgPlaceholder')}
            searchPlaceholder={t('filters.searchOrgs')}
            emptyText={t('filters.noOrgFound')}
            className="h-9 shadow-shadow"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs uppercase font-heading">{t('filters.rating')}</Label>
          <Combobox
            options={filteredAgeRatingValues.map((rating) => ({
              value: rating.id.toString(),
              label: rating.name,
            }))}
            value={filters.ageRatingValue?.toString() ?? null}
            onValueChange={(val) => dispatch(setAgeRatingValue(val ? Number(val) : null))}
            placeholder={t('filters.selectRating')}
            searchPlaceholder={t('filters.searchRatings')}
            emptyText={t('filters.selectOrgFirst')}
            disabled={filters.ageRatingOrg === null}
            className="h-9 shadow-shadow"
          />
        </div>
      </div>
    </section>
  );
};
