import { describe, expect, it } from 'vitest';
import { resolveDetailFilterParams, stripCompanyRoles } from '@/lib/detailFilterLinks';

describe('detailFilterLinks', () => {
  it('resolves known catalog genres, themes, and platforms to URL search params', () => {
    expect(resolveDetailFilterParams('genres', 'Role-playing (RPG)')).toEqual({ g: '12' });
    expect(resolveDetailFilterParams('themes', 'Horror')).toEqual({ t: '19' });
    expect(resolveDetailFilterParams('platforms', 'PlayStation 2')).toEqual({ p: '8' });
    expect(resolveDetailFilterParams('gameModes', 'Co-operative')).toEqual({ gm: '3' });
  });

  it('returns null for unknown catalog items so non-filterable badges stay static', () => {
    expect(resolveDetailFilterParams('platforms', 'Nonexistent Console 9000')).toBeNull();
  });

  it('maps keywords to q and strips role suffixes from company labels', () => {
    expect(resolveDetailFilterParams('keywords', 'time travel')).toEqual({ q: 'time travel' });
    expect(stripCompanyRoles('Team Ico (Developer, Publisher)')).toBe('Team Ico');
    expect(resolveDetailFilterParams('company', 'Team Ico (Developer)')).toEqual({
      dev: 'Team Ico',
    });
  });
});
