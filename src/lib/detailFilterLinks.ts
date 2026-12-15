import { GAME_MODES, GENRES, PERSPECTIVES, PLATFORMS, THEMES } from '@/config/constants';

export type DetailFilterKind =
  | 'genres'
  | 'themes'
  | 'platforms'
  | 'gameModes'
  | 'perspectives'
  | 'keywords'
  | 'company';

type CatalogFilterKind = 'genres' | 'themes' | 'platforms' | 'gameModes' | 'perspectives';

const buildIdByName = (items: readonly { id: number; name: string }[]): Map<string, number> =>
  new Map(items.map((item) => [item.name.toLowerCase(), item.id]));

const CATALOG_MAP: Record<CatalogFilterKind, { param: string; ids: Map<string, number> }> = {
  genres: { param: 'g', ids: buildIdByName(GENRES) },
  themes: { param: 't', ids: buildIdByName(THEMES) },
  platforms: { param: 'p', ids: buildIdByName(PLATFORMS) },
  gameModes: { param: 'gm', ids: buildIdByName(GAME_MODES) },
  perspectives: { param: 'pr', ids: buildIdByName(PERSPECTIVES) },
};

export const stripCompanyRoles = (label: string): string =>
  label.replace(/\s*\([^)]*\)\s*$/, '').trim();

export const resolveDetailFilterParams = (
  kind: DetailFilterKind,
  rawValue: string,
): Record<string, string> | null => {
  const trimmed = rawValue.trim();
  if (trimmed.length === 0) {
    return null;
  }

  if (kind === 'keywords') {
    return { q: trimmed };
  }

  if (kind === 'company') {
    const companyName = stripCompanyRoles(trimmed);
    return companyName.length > 0 ? { dev: companyName } : null;
  }

  const catalog = CATALOG_MAP[kind];
  const matchedId = catalog.ids.get(trimmed.toLowerCase());
  if (matchedId === undefined) {
    return null;
  }

  return { [catalog.param]: String(matchedId) };
};
