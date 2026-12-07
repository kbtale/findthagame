import type { Middleware } from '@reduxjs/toolkit';

let hasWarmedUp = false;

const FILTER_ACTIONS = new Set([
  'detective/setPlatformIds',
  'detective/setYearRange',
  'detective/setGenreIds',
  'detective/setThemeIds',
  'detective/setGameModeId',
  'detective/setPerspectiveId',
  'detective/setAgeRatingOrg',
  'detective/setAgeRatingValue',
  'detective/setCategoryId',
  'detective/setStatusId',
  'detective/setDeveloperId',
]);

const getActionType = (action: unknown): string | null => {
  if (typeof action !== 'object' || action === null || !('type' in action)) {
    return null;
  }
  const typeValue = (action as { type?: unknown }).type;
  return typeof typeValue === 'string' ? typeValue : null;
};

export const warmupMiddleware: Middleware = () => (next) => (action) => {
  const actionType = getActionType(action);
  if (!hasWarmedUp && actionType !== null && FILTER_ACTIONS.has(actionType)) {
    hasWarmedUp = true;
    void fetch('/api/warmup', { method: 'GET' }).catch(() => {
      hasWarmedUp = false;
    });
  }

  return next(action);
};
