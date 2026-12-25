const rawApiUrl: unknown = import.meta.env.VITE_API_URL;

export const env = {
  API_URL: typeof rawApiUrl === 'string' && rawApiUrl.length > 0 ? rawApiUrl : '/api',
  AI: import.meta.env.VITE_USE_GROQ === true
    ? { name: 'Groq AI', url: 'https://groq.com/' }
    : { name: 'Google Gemini', url: 'https://ai.google.dev/gemini-api' },
} as const;
