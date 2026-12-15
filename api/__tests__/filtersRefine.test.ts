import { describe, expect, it } from 'vitest';
import { buildFilterUserMessage } from '../filters';

describe('buildFilterUserMessage', () => {
  it('returns plain description when no active filters are provided', () => {
    expect(buildFilterUserMessage('racing game with clowns', null)).toBe(
      'racing game with clowns',
    );
    expect(buildFilterUserMessage('racing game with clowns', {})).toBe('racing game with clowns');
  });

  it('includes sanitized current filters when refining an existing search', () => {
    const message = buildFilterUserMessage('actually it was 2D and had co-op', {
      platformIds: [8],
      genreIds: [12],
    });
    expect(message).toContain('Current active filters (JSON):');
    expect(message).toContain('"platformIds":[8]');
    expect(message).toContain('actually it was 2D and had co-op');
  });
});
