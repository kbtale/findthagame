import type { TFunction } from 'i18next';
import { optionLabel, type OptionNamespace } from '@/lib/optionLabels';
import type { MatchReason } from '@/models/MatchReason';

const SIMPLE_REASON_KEYS: Partial<Record<MatchReason['kind'], string>> = {
  exactTitle: 'matchReasons.exactTitle',
  titleMatch: 'matchReasons.titleMatch',
  altTitle: 'matchReasons.altTitle',
  keywordMatch: 'matchReasons.keywordMatch',
  summaryMatch: 'matchReasons.summaryMatch',
  ageRating: 'matchReasons.ageRating',
};

const OPTION_NAMESPACES: Partial<Record<MatchReason['kind'], OptionNamespace>> = {
  platform: 'platforms',
  genre: 'genres',
  theme: 'themes',
  gameMode: 'gameModes',
  perspective: 'perspectives',
};

export const formatMatchReason = (reason: MatchReason, t: TFunction): string => {
  const simpleKey = SIMPLE_REASON_KEYS[reason.kind];
  if (simpleKey !== undefined) {
    return t(simpleKey);
  }

  const namespace = OPTION_NAMESPACES[reason.kind];
  if (namespace !== undefined && 'name' in reason) {
    return optionLabel(t, namespace, reason.name);
  }

  if (reason.kind === 'company') {
    return `${reason.name} (${t(`matchReasons.${reason.role}`)})`;
  }

  if (reason.kind === 'year') {
    return t('matchReasons.yearMatch', { year: reason.year });
  }

  return '';
};
