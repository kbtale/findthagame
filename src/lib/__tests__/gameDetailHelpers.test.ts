import { describe, expect, it } from 'vitest';
import { parseTranslatedSections, shouldUseHistoryBack } from '@/lib/gameDetailHelpers';

describe('parseTranslatedSections', () => {
  it('maps both summary and storyline when separated by delimiter', () => {
    expect(parseTranslatedSections('Resumen\n\n---\n\nHistoria', true, true)).toEqual({
      summary: 'Resumen',
      storyline: 'Historia',
    });
  });

  it('maps storyline-only games to storyline instead of summary', () => {
    expect(parseTranslatedSections('Historia completa', false, true)).toEqual({
      summary: undefined,
      storyline: 'Historia completa',
    });
  });

  it('maps summary-only games to summary', () => {
    expect(parseTranslatedSections('Resumen corto', true, false)).toEqual({
      summary: 'Resumen corto',
      storyline: undefined,
    });
  });
});

describe('shouldUseHistoryBack', () => {
  it('uses browser history when user navigated from in-app results', () => {
    expect(
      shouldUseHistoryBack({
        hasInAppState: true,
        historyLength: 1,
        referrer: '',
        currentOrigin: 'https://findthagame.com',
      }),
    ).toBe(true);
  });

  it('falls back to home when opened directly in a new tab', () => {
    expect(
      shouldUseHistoryBack({
        hasInAppState: false,
        historyLength: 1,
        referrer: '',
        currentOrigin: 'https://findthagame.com',
      }),
    ).toBe(false);
  });

  it('falls back to home when opened from an external referrer', () => {
    expect(
      shouldUseHistoryBack({
        hasInAppState: false,
        historyLength: 4,
        referrer: 'https://reddit.com/r/tipofmyjoystick',
        currentOrigin: 'https://findthagame.com',
      }),
    ).toBe(false);
  });

  it('uses browser history when referrer is same-origin', () => {
    expect(
      shouldUseHistoryBack({
        hasInAppState: false,
        historyLength: 3,
        referrer: 'https://findthagame.com/?q=zelda',
        currentOrigin: 'https://findthagame.com',
      }),
    ).toBe(true);
  });
});
