import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { resolveDetailFilterParams, type DetailFilterKind } from '@/lib/detailFilterLinks';
import { optionLabel, type OptionNamespace } from '@/lib/optionLabels';

interface GameBadgeGroupProps {
  label: string;
  items: readonly string[];
  namespace?: OptionNamespace | undefined;
  filterKind?: DetailFilterKind | undefined;
  onSelectFilter?: ((params: Record<string, string>) => void) | undefined;
}

export const GameBadgeGroup = ({
  label,
  items,
  namespace,
  filterKind,
  onSelectFilter,
}: GameBadgeGroupProps): ReactNode => {
  const { t } = useTranslation();

  if (items.length === 0) {
    return null;
  }

  return (
    <div>
      <span className="font-heading uppercase text-xs opacity-60">{label}</span>
      <div className="flex flex-wrap gap-1 mt-1">
        {items.map((item) => {
          const display = namespace !== undefined ? optionLabel(t, namespace, item) : item;
          const params =
            filterKind !== undefined && onSelectFilter !== undefined
              ? resolveDetailFilterParams(filterKind, item)
              : null;

          if (params === null || onSelectFilter === undefined) {
            return (
              <Badge key={item} variant="neutral">
                {display}
              </Badge>
            );
          }

          return (
            <button
              key={item}
              type="button"
              onClick={() => onSelectFilter(params)}
              title={t('gameDetail.filterBy', { value: display })}
              className="inline-flex cursor-pointer rounded-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border"
            >
              <Badge
                variant="neutral"
                className="hover:bg-main hover:text-main-foreground transition-colors"
              >
                {display}
              </Badge>
            </button>
          );
        })}
      </div>
    </div>
  );
};
