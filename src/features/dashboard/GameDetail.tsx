import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import { translateGameText } from '@/api/client';
import { GameDetailCard } from '@/features/dashboard/game-detail/GameDetailCard';
import { NavigationHeader } from '@/features/dashboard/game-detail/NavigationHeader';
import { parseTranslatedSections, type TranslatedSections } from '@/lib/gameDetailHelpers';
import { isEditableTarget, resolveDetailShortcut } from '@/lib/keyboardShortcuts';
import type { GameResult } from '@/models/AppTypes';
import { updateGameTranslation } from '@/store/slices/resultsSlice';

interface GameDetailProps {
  game: GameResult | null;
  onBack?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}

type TranslationUiState =
  | { status: 'idle'; showOriginal: boolean }
  | { status: 'translating' };

const shareCurrentPage = async (title: string, copiedLabel: string): Promise<void> => {
  const url = window.location.href;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url });
    } catch {
      return;
    }
    return;
  }

  try {
    await navigator.clipboard.writeText(url);
  } catch {
    toast(copiedLabel, { duration: 2000 });
    return;
  }
  toast(copiedLabel, { duration: 2000 });
};

const hasTranslatedCopy = (sections: TranslatedSections | undefined): boolean =>
  sections !== undefined && (sections.summary !== undefined || sections.storyline !== undefined);

const resolveDisplayedCopy = (
  game: GameResult | null,
  language: string,
  showOriginal: boolean,
  localTranslation: TranslatedSections | undefined,
): {
  hasTranslation: boolean;
  displaySummary: string | undefined;
  displayStoryline: string | undefined;
} => {
  if (game === null) {
    return { hasTranslation: false, displaySummary: undefined, displayStoryline: undefined };
  }
  const cached = localTranslation ?? game.translations?.[language];
  const hasTranslation = hasTranslatedCopy(cached);
  if (hasTranslation && !showOriginal && cached !== undefined) {
    return {
      hasTranslation,
      displaySummary: cached.summary,
      displayStoryline: cached.storyline,
    };
  }
  return {
    hasTranslation,
    displaySummary: game.summary,
    displayStoryline: game.storyline,
  };
};

const useGameTranslation = (game: GameResult | null, language: string, errorLabel: string) => {
  const dispatch = useDispatch();
  const [state, setState] = useState<TranslationUiState>({ status: 'idle', showOriginal: false });
  const [localTranslations, setLocalTranslations] = useState<Record<string, TranslatedSections>>(
    {},
  );

  const cacheKey = game ? `${game.id}:${language}` : '';
  const isTranslating = state.status === 'translating';
  const showOriginal = state.status === 'idle' && state.showOriginal;
  const copy = resolveDisplayedCopy(game, language, showOriginal, localTranslations[cacheKey]);

  const translateNow = useCallback(async () => {
    if (!game) return;
    const hasSummary = Boolean(game.summary);
    const hasStoryline = Boolean(game.storyline);
    if (!hasSummary && !hasStoryline) return;

    setState({ status: 'translating' });
    try {
      const combined = [game.summary, game.storyline].filter(Boolean).join('\n\n---\n\n');
      const translatedText = await translateGameText(combined, language);
      const parsed = parseTranslatedSections(translatedText, hasSummary, hasStoryline);
      if (parsed.summary !== undefined || parsed.storyline !== undefined) {
        setLocalTranslations((prev) => ({ ...prev, [`${game.id}:${language}`]: parsed }));
        dispatch(
          updateGameTranslation({
            gameId: game.id,
            lang: language,
            summary: parsed.summary,
            storyline: parsed.storyline,
          }),
        );
      } else {
        toast.error(errorLabel);
      }
      setState({ status: 'idle', showOriginal: false });
    } catch {
      toast.error(errorLabel);
      setState({ status: 'idle', showOriginal: false });
    }
  }, [game, language, dispatch, errorLabel]);

  const toggleTranslation = useCallback(() => {
    if (copy.hasTranslation) {
      setState({ status: 'idle', showOriginal: !showOriginal });
    } else {
      void translateNow();
    }
  }, [copy.hasTranslation, showOriginal, translateNow]);

  return {
    isTranslating,
    hasTranslation: copy.hasTranslation,
    showOriginal,
    toggleTranslation,
    displaySummary: copy.displaySummary,
    displayStoryline: copy.displayStoryline,
  };
};

const useDetailKeyboardShortcuts = (options: {
  enabled: boolean;
  isLightboxOpen: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onBack?: (() => void) | undefined;
  onPrev?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
}): void => {
  const { enabled, isLightboxOpen, hasPrev, hasNext, onBack, onPrev, onNext } = options;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if (document.querySelector('[role="dialog"]') !== null) return;
      const action = resolveDetailShortcut(event.key, { isLightboxOpen, hasPrev, hasNext });
      if (action === 'back') onBack?.();
      else if (action === 'prev') onPrev?.();
      else if (action === 'next') onNext?.();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, isLightboxOpen, hasPrev, hasNext, onBack, onPrev, onNext]);
};

export const GameDetail = ({
  game,
  onBack,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
  isFavorite = false,
  onToggleFavorite,
}: GameDetailProps): ReactNode => {
  const { t, i18n } = useTranslation();
  const translation = useGameTranslation(game, i18n.language, t('gameDetail.translateError'));
  const [isLightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!game) return;
    document.title = `${game.title} | FindThaGame`;
    return () => {
      document.title = 'FindThaGame';
    };
  }, [game]);

  useDetailKeyboardShortcuts({
    enabled: game !== null,
    isLightboxOpen,
    hasPrev,
    hasNext,
    onBack,
    onPrev,
    onNext,
  });

  if (!game) {
    return null;
  }

  return (
    <div className="pb-20">
      <NavigationHeader
        onBack={onBack}
        onPrev={onPrev}
        onNext={onNext}
        hasPrev={hasPrev}
        hasNext={hasNext}
        isNotEnglish={i18n.language !== 'en'}
        isTranslating={translation.isTranslating}
        hasTranslation={translation.hasTranslation}
        showOriginal={translation.showOriginal}
        onToggleTranslation={translation.toggleTranslation}
        isFavorite={isFavorite}
        onToggleFavorite={() => onToggleFavorite?.()}
      />

      <GameDetailCard
        game={game}
        displaySummary={translation.displaySummary}
        displayStoryline={translation.displayStoryline}
        onShare={() => void shareCurrentPage(game.title, t('gameDetail.linkCopied'))}
        onLightboxOpenChange={setLightboxOpen}
      />
    </div>
  );
};
