import { useMemo, type ReactNode } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import { Combobox } from '@/components/ui/combobox';
import { Label } from '@/components/ui/label';
import { Multiselect, type MultiselectOption } from '@/components/ui/multiselect';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { GAME_MODES, GENRES, PERSPECTIVES, THEMES } from '@/config/constants';
import { FilterSectionHeader } from '@/features/dashboard/filters/FilterSectionHeader';
import type { FilterState } from '@/models/AppTypes';
import {
  setGameModeId,
  setGenreIds,
  setPerspectiveId,
  setThemeIds,
} from '@/store/slices/detectiveSlice';

const buildTagOptions = (t: TFunction): MultiselectOption[] =>
  [
    ...GENRES.map((genre) => ({
      value: `G-${genre.id}`,
      label: t(`genres.${genre.id}`, genre.name),
    })),
    ...THEMES.map((theme) => ({
      value: `T-${theme.id}`,
      label: t(`themes.${theme.id}`, theme.name),
    })),
  ].sort((a, b) => a.label.localeCompare(b.label));

const splitTagValues = (values: readonly string[]): { genreIds: number[]; themeIds: number[] } => ({
  genreIds: values.filter((val) => val.startsWith('G-')).map((val) => Number(val.slice(2))),
  themeIds: values.filter((val) => val.startsWith('T-')).map((val) => Number(val.slice(2))),
});

interface ClassificationSectionProps {
  filters: FilterState;
}

export const ClassificationSection = ({ filters }: ClassificationSectionProps): ReactNode => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const tagOptions = useMemo(() => buildTagOptions(t), [t]);
  const currentTags = useMemo(
    () => [
      ...filters.genreIds.map((id) => `G-${id}`),
      ...filters.themeIds.map((id) => `T-${id}`),
    ],
    [filters.genreIds, filters.themeIds],
  );

  const handleTagsChange = (newValues: string[]) => {
    const { genreIds, themeIds } = splitTagValues(newValues);
    dispatch(setGenreIds(genreIds));
    dispatch(setThemeIds(themeIds));
  };

  const handleResetClassification = () => {
    dispatch(setGenreIds([]));
    dispatch(setThemeIds([]));
    dispatch(setGameModeId(null));
    dispatch(setPerspectiveId(null));
  };

  return (
    <section className="space-y-4">
      <FilterSectionHeader
        indexLabel="03"
        title={t('filters.dataClass')}
        onReset={handleResetClassification}
      />

      <div className="space-y-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Label className="text-xs uppercase font-heading">{t('filters.genres')}</Label>
          </TooltipTrigger>
          <TooltipContent>
            <p className="max-w-xs">{t('filters.genreHint')}</p>
          </TooltipContent>
        </Tooltip>
        <Multiselect
          options={tagOptions}
          value={currentTags}
          onValueChange={handleTagsChange}
          placeholder={t('filters.selectGenres')}
          searchPlaceholder={t('filters.searchGenres')}
          emptyText={t('filters.noGenreFound')}
          maxDisplayItems={4}
          className="shadow-shadow"
        />
      </div>

      <div className="grid grid-cols-1 min-[395px]:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs uppercase font-heading">{t('filters.mode')}</Label>
          <Combobox
            options={GAME_MODES.map((mode) => ({
              value: mode.id.toString(),
              label: t(`gameModes.${mode.id}`, mode.name),
            }))}
            value={filters.gameModeId?.toString() ?? null}
            onValueChange={(val) => dispatch(setGameModeId(val ? Number(val) : null))}
            placeholder={t('filters.anyMode')}
            searchPlaceholder={t('filters.searchModes')}
            emptyText={t('filters.noModeFound')}
            className="h-9 shadow-shadow"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs uppercase font-heading">{t('filters.view')}</Label>
          <Combobox
            options={PERSPECTIVES.map((perspective) => ({
              value: perspective.id.toString(),
              label: t(`perspectives.${perspective.id}`, perspective.name),
            }))}
            value={filters.perspectiveId?.toString() ?? null}
            onValueChange={(val) => dispatch(setPerspectiveId(val ? Number(val) : null))}
            placeholder={t('filters.anyView')}
            searchPlaceholder={t('filters.searchViews')}
            emptyText={t('filters.noViewFound')}
            className="h-9 shadow-shadow"
          />
        </div>
      </div>
    </section>
  );
};
