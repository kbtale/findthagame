export const readStorageString = (key: string): string | null => {
  if (typeof localStorage === 'undefined') {
    return null;
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const writeStorageString = (key: string, value: string): void => {
  if (typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
};

export const readSessionString = (key: string): string => {
  if (typeof sessionStorage === 'undefined') {
    return '';
  }
  try {
    return sessionStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
};

export const writeSessionString = (key: string, value: string): void => {
  if (typeof sessionStorage === 'undefined') {
    return;
  }
  try {
    sessionStorage.setItem(key, value);
  } catch {
    return;
  }
};

export const readStorageJson = <T>(
  key: string,
  validate: (value: unknown) => value is T,
  fallback: T,
): T => {
  const raw = readStorageString(key);
  if (raw === null) {
    return fallback;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return validate(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export const writeStorageJson = (key: string, value: unknown): void => {
  try {
    writeStorageString(key, JSON.stringify(value));
  } catch {
    return;
  }
};
