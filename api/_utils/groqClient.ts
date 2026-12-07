import Groq from 'groq-sdk';

let cachedClient: Groq | null = null;

export const getGroqClient = (): Groq => {
  if (cachedClient !== null) {
    return cachedClient;
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is missing');
  }

  cachedClient = new Groq({ apiKey });
  return cachedClient;
};

export const resetGroqClientForTests = (): void => {
  cachedClient = null;
};
