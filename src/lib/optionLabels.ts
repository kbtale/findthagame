import type { TFunction } from 'i18next';
import {
  GAME_MODES_BY_NAME,
  GENRES_BY_NAME,
  PERSPECTIVES_BY_NAME,
  PLATFORMS_BY_NAME,
  THEMES_BY_NAME,
} from '@/config/constants';

export type OptionNamespace = 'genres' | 'themes' | 'gameModes' | 'perspectives' | 'platforms';

const NAMESPACE_MAPS: Record<OptionNamespace, Map<string, number>> = {
  genres: GENRES_BY_NAME,
  themes: THEMES_BY_NAME,
  gameModes: GAME_MODES_BY_NAME,
  perspectives: PERSPECTIVES_BY_NAME,
  platforms: PLATFORMS_BY_NAME,
};

export const optionLabel = (t: TFunction, namespace: OptionNamespace, name: string): string => {
  const id = NAMESPACE_MAPS[namespace].get(name.toLowerCase().trim());
  if (id === undefined) {
    return name;
  }
  return t(`${namespace}.${id}`, name);
};
