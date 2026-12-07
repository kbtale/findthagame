const rawApiUrl: unknown = import.meta.env.VITE_API_URL;

export const env = {
  API_URL: typeof rawApiUrl === 'string' && rawApiUrl.length > 0 ? rawApiUrl : '/api',
} as const;
