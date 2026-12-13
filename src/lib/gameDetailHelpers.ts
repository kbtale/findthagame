export interface TranslatedSections {
  summary?: string | undefined;
  storyline?: string | undefined;
}

const nonEmpty = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed !== undefined && trimmed.length > 0 ? trimmed : undefined;
};

export const parseTranslatedSections = (
  translatedText: string,
  hasSummary: boolean,
  hasStoryline: boolean,
): TranslatedSections => {
  const trimmed = translatedText.trim();
  if (trimmed.length === 0) {
    return { summary: undefined, storyline: undefined };
  }

  if (hasSummary && hasStoryline) {
    const parts = trimmed.split(/\s*---\s*/);
    return {
      summary: nonEmpty(parts[0]),
      storyline: nonEmpty(parts.slice(1).join(' --- ')),
    };
  }

  if (hasSummary) {
    return { summary: trimmed, storyline: undefined };
  }

  if (hasStoryline) {
    return { summary: undefined, storyline: trimmed };
  }

  return { summary: undefined, storyline: undefined };
};

export interface BackNavigationContext {
  hasInAppState: boolean;
  historyLength: number;
  referrer: string;
  currentOrigin: string;
}

export const shouldUseHistoryBack = ({
  hasInAppState,
  historyLength,
  referrer,
  currentOrigin,
}: BackNavigationContext): boolean => {
  if (hasInAppState) {
    return true;
  }
  if (historyLength <= 1) {
    return false;
  }
  if (referrer.length === 0) {
    return false;
  }
  try {
    return new URL(referrer).origin === currentOrigin;
  } catch {
    return false;
  }
};
