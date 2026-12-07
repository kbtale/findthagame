import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import { Combobox } from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Multiselect } from '@/components/ui/multiselect';
import { GAME_CATEGORIES, GAME_STATUSES, PLATFORMS } from '@/config/constants';
import { FilterSectionHeader } from '@/features/dashboard/filters/FilterSectionHeader';
import type { FilterState } from '@/models/AppTypes';
import {
  setCategoryId,
  setDeveloperId,
  setPlatformIds,
  setStatusId,
} from '@/store/slices/detectiveSlice';

interface CoreSpecsSectionProps {
  filters: FilterState;
}

export const CoreSpecsSection = ({ filters }: CoreSpecsSectionProps): ReactNode => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const platformOptions = useMemo(
    () =>
      PLATFORMS.map((platform) => ({
        value: platform.id.toString(),
        label: t(`platforms.${platform.id}`, platform.name),
      })).sort((a, b) => a.label.localeCompare(b.label)),
    [t],
  );

  const handleResetCore = () => {
    dispatch(setCategoryId(null));
    dispatch(setStatusId(null));
    dispatch(setPlatformIds([]));
    dispatch(setDeveloperId(''));
  };

  return (
    <section className="space-y-4">
      <FilterSectionHeader
        indexLabel="01"
        title={t('filters.coreSpecs')}
        onReset={handleResetCore}
      />

      <div className="grid grid-cols-1 min-[395px]:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs uppercase font-heading">{t('filters.category')}</Label>
          <Combobox
            options={GAME_CATEGORIES.map((category) => ({
              value: category.id.toString(),
              label: t(`gameCategory.${category.id}`, category.name),
            }))}
            value={filters.categoryId?.toString() ?? null}
            onValueChange={(val) => dispatch(setCategoryId(val ? Number(val) : null))}
            placeholder={t('filters.anyCategory')}
            searchPlaceholder={t('filters.searchCategories')}
            emptyText={t('filters.noCategoryFound')}
            className="h-9 shadow-shadow"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs uppercase font-heading">{t('filters.status')}</Label>
          <Combobox
            options={GAME_STATUSES.map((status) => ({
              value: status.id.toString(),
              label: t(`gameStatus.${status.id}`, status.name),
            }))}
            value={filters.statusId?.toString() ?? null}
            onValueChange={(val) => dispatch(setStatusId(val ? Number(val) : null))}
            placeholder={t('filters.anyStatus')}
            searchPlaceholder={t('filters.searchStatuses')}
            emptyText={t('filters.noStatusFound')}
            className="h-9 shadow-shadow"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs uppercase font-heading">{t('filters.developer')}</Label>
        <Input
          placeholder={t('filters.developerPlaceholder')}
          className="h-9 bg-background font-base shadow-shadow"
          value={filters.developerName}
          onChange={(event) => dispatch(setDeveloperId(event.target.value))}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs uppercase font-heading">{t('filters.platform')}</Label>
        <Multiselect
          options={platformOptions}
          value={filters.platformIds.map((id) => id.toString())}
          onValueChange={(values) => dispatch(setPlatformIds(values.map(Number)))}
          placeholder={t('filters.anyPlatform')}
          searchPlaceholder={t('filters.searchPlatforms')}
          emptyText={t('filters.noPlatformFound')}
          maxDisplayItems={3}
          className="shadow-shadow"
        />
      </div>
    </section>
  );
};
