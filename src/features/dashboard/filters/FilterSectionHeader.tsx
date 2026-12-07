import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface FilterSectionHeaderProps {
  indexLabel: string;
  title: string;
  onReset: () => void;
}

export const FilterSectionHeader = ({
  indexLabel,
  title,
  onReset,
}: FilterSectionHeaderProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-2 border-b-2 border-border pb-1">
      <span className="bg-foreground text-background text-xs font-heading px-1">{indexLabel}</span>
      <h3 className="text-sm font-heading uppercase tracking-widest text-muted-foreground">
        {title}
      </h3>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={onReset}
            className="ml-auto text-xs font-heading uppercase opacity-50 hover:opacity-100 transition-opacity cursor-pointer"
          >
            {t('filters.clear')}
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{t('filters.clearSection')}</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
};
