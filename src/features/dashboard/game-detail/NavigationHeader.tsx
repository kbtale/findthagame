import { memo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface NavigationHeaderProps {
  onBack?: (() => void) | undefined;
  onPrev?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
  hasPrev: boolean;
  hasNext: boolean;
  isNotEnglish: boolean;
  isTranslating: boolean;
  hasTranslation: boolean;
  showOriginal: boolean;
  onToggleTranslation: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

export const NavigationHeader = memo(
  ({
    onBack,
    onPrev,
    onNext,
    hasPrev,
    hasNext,
    isNotEnglish,
    isTranslating,
    hasTranslation,
    showOriginal,
    onToggleTranslation,
    isFavorite,
    onToggleFavorite,
  }: NavigationHeaderProps): ReactNode => {
    const { t } = useTranslation();

    const getButtonText = (): string => {
      if (isTranslating) return t('gameDetail.translating');
      if (hasTranslation && !showOriginal) return t('gameDetail.seeOriginal');
      return t('gameDetail.translate');
    };

    return (
      <div className="flex items-center justify-between mb-6 p-4 bg-[var(--main)] border-2 border-border rounded-base">
        <Button
          onClick={onBack}
          className="flex items-center gap-2 bg-[var(--chart-3)] text-white hover:bg-[var(--chart-3)]/90"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden md:inline">{t('gameDetail.backToResults')}</span>
          <span className="md:hidden">{t('gameDetail.back')}</span>
        </Button>
        <div className="flex items-center gap-2">
          {isNotEnglish && (
            <Button
              onClick={onToggleTranslation}
              disabled={isTranslating}
              size="icon"
              className="bg-[var(--chart-3)] text-white hover:bg-[var(--chart-3)]/90 md:w-auto md:px-4"
            >
              <Languages className="w-4 h-4" />
              <span className="hidden md:inline md:ml-2">{getButtonText()}</span>
            </Button>
          )}
          <Button
            onClick={onToggleFavorite}
            size="icon"
            className={
              isFavorite
                ? 'bg-red-500 text-white hover:bg-red-600'
                : 'bg-[var(--chart-3)] text-white hover:bg-[var(--chart-3)]/90'
            }
            title={isFavorite ? t('favorites.removeTitle') : t('favorites.addTitle')}
          >
            <Heart className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
          </Button>
          <Button
            onClick={onPrev}
            disabled={!hasPrev}
            size="icon"
            className="bg-[var(--chart-3)] text-white hover:bg-[var(--chart-3)]/90 disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            onClick={onNext}
            disabled={!hasNext}
            size="icon"
            className="bg-[var(--chart-3)] text-white hover:bg-[var(--chart-3)]/90 disabled:opacity-50"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  },
);
