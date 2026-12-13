export type DetailShortcutAction = 'back' | 'prev' | 'next' | null;

export const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
};

export const isSearchFocusShortcut = (event: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}): boolean => event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey;

export const resolveDetailShortcut = (
  key: string,
  options: { isLightboxOpen: boolean; hasPrev: boolean; hasNext: boolean },
): DetailShortcutAction => {
  if (options.isLightboxOpen) {
    return null;
  }
  if (key === 'Escape') {
    return 'back';
  }
  if (key === 'ArrowLeft' && options.hasPrev) {
    return 'prev';
  }
  if (key === 'ArrowRight' && options.hasNext) {
    return 'next';
  }
  return null;
};
