import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildActiveFilterChips, toggleMainGamesOnly } from '@/lib/activeFilterChips';
import type { FilterState } from '@/models/AppTypes';

interface ActiveFilterChipsBarProps {
  filters: FilterState;
  hasResults: boolean;
  onChangeFilters: (nextFilters: FilterState) => void;
  onClearAll: () => void;
}

export const ActiveFilterChipsBar = ({
  filters,
  hasResults,
  onChangeFilters,
  onClearAll,
}: ActiveFilterChipsBarProps): ReactNode => {
  const { t } = useTranslation();
  const chips = useMemo(() => buildActiveFilterChips(filters, t), [filters, t]);

  if (chips.length === 0 && !hasResults) {
    return null;
  }

  const isMainGamesOnly = filters.categoryId === 0;

  return (
    <div
      aria-label={t('filters.activeFilters')}
      className="flex flex-wrap items-center gap-2 mb-4"
    >
      <Button
        type="button"
        size="sm"
        variant={isMainGamesOnly ? 'default' : 'neutral'}
        onClick={() => onChangeFilters(toggleMainGamesOnly(filters))}
        className="h-8 text-xs font-heading"
      >
        {isMainGamesOnly && <Check className="w-3.5 h-3.5" />}
        {t('filters.mainGamesOnly')}
      </Button>

      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          onClick={() => onChangeFilters(chip.remove(filters))}
          aria-label={t('filters.removeFilter', { label: chip.label })}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-base bg-secondary-background text-foreground border-2 border-border rounded-base shadow-shadow hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all cursor-pointer"
        >
          <span className="max-w-[180px] truncate">{chip.label}</span>
          <X className="w-3.5 h-3.5 shrink-0 opacity-70" />
        </button>
      ))}

      {chips.length >= 2 && (
        <Button
          type="button"
          size="sm"
          variant="neutral"
          onClick={onClearAll}
          className="h-8 text-xs font-heading uppercase"
        >
          {t('filters.clear')}
        </Button>
      )}
    </div>
  );
};
