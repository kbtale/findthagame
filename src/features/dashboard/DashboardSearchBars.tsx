import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export const BrandHeader = (): ReactNode => (
  <img src="/img/Logo.png" alt="FindThaGame" className="h-full w-auto object-contain" />
);

interface DesktopSearchBarProps {
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  onSubmit: () => void;
}

export const DesktopSearchBar = ({
  searchTerm,
  onSearchTermChange,
  onSubmit,
}: DesktopSearchBarProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground italic">{t('dashboard.optionalFieldsHint')}</p>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <label className="text-xs font-heading uppercase tracking-widest cursor-pointer">
              {t('dashboard.keywords')}
            </label>
          </TooltipTrigger>
          <TooltipContent>{t('dashboard.keywordsTooltip')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <div className="relative">
        <Input
          data-search-input="desktop"
          placeholder={t('dashboard.searchPlaceholder')}
          value={searchTerm}
          onChange={(event) => onSearchTermChange(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && onSubmit()}
          className="pl-10 bg-secondary-background border-border shadow-shadow font-base"
        />
        <Search className="absolute left-3 top-2.5 h-5 w-5 opacity-50" />
      </div>
    </div>
  );
};

interface MobileSearchBarProps {
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  onSubmit: () => void;
  onFocus: () => void;
}

export const MobileSearchBar = ({
  searchTerm,
  onSearchTermChange,
  onSubmit,
  onFocus,
}: MobileSearchBarProps): ReactNode => {
  const { t } = useTranslation();

  return (
    <div className="relative flex-1">
      <Input
        data-search-input="mobile"
        placeholder={t('dashboard.mobileSearchPlaceholder')}
        value={searchTerm}
        onChange={(event) => onSearchTermChange(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && onSubmit()}
        className="pl-10 bg-secondary-background font-bold border-border shadow-none focus:shadow-shadow transition-all"
        onFocus={onFocus}
      />
      <Search className="absolute left-3 top-2.5 h-5 w-5 opacity-50" />
    </div>
  );
};
