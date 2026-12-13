import { describe, expect, it } from 'vitest';
import { isSearchFocusShortcut, resolveDetailShortcut } from '../keyboardShortcuts';

describe('keyboardShortcuts', () => {
  it('recognizes unmodified slash as search focus shortcut', () => {
    expect(isSearchFocusShortcut({ key: '/', ctrlKey: false, metaKey: false, altKey: false })).toBe(
      true,
    );
    expect(isSearchFocusShortcut({ key: '/', ctrlKey: true, metaKey: false, altKey: false })).toBe(
      false,
    );
    expect(isSearchFocusShortcut({ key: 'k', ctrlKey: false, metaKey: false, altKey: false })).toBe(
      false,
    );
  });

  it('resolves Escape, ArrowLeft, and ArrowRight when lightbox is closed', () => {
    expect(
      resolveDetailShortcut('Escape', { isLightboxOpen: false, hasPrev: true, hasNext: true }),
    ).toBe('back');
    expect(
      resolveDetailShortcut('ArrowLeft', { isLightboxOpen: false, hasPrev: true, hasNext: true }),
    ).toBe('prev');
    expect(
      resolveDetailShortcut('ArrowLeft', { isLightboxOpen: false, hasPrev: false, hasNext: true }),
    ).toBeNull();
    expect(
      resolveDetailShortcut('ArrowRight', { isLightboxOpen: false, hasPrev: true, hasNext: true }),
    ).toBe('next');
    expect(
      resolveDetailShortcut('ArrowRight', { isLightboxOpen: false, hasPrev: true, hasNext: false }),
    ).toBeNull();
  });

  it('suppresses detail navigation shortcuts while lightbox is open', () => {
    expect(
      resolveDetailShortcut('Escape', { isLightboxOpen: true, hasPrev: true, hasNext: true }),
    ).toBeNull();
    expect(
      resolveDetailShortcut('ArrowLeft', { isLightboxOpen: true, hasPrev: true, hasNext: true }),
    ).toBeNull();
    expect(
      resolveDetailShortcut('ArrowRight', { isLightboxOpen: true, hasPrev: true, hasNext: true }),
    ).toBeNull();
  });
});
