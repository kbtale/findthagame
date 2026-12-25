import { APIError } from 'groq-sdk';
import { getGroqClient } from './groqClient.js';
import { isRecord } from './http.js';

const MODELS = {
  gemini: {
    filters: 'gemini-3.6-flash',
    fallback: 'gemini-3.1-flash-lite',
    query: 'gemini-3.1-flash-lite',
    translation: 'gemini-3.1-flash-lite',
  },
  groq: {
    filters: 'openai/gpt-oss-120b',
    fallback: 'openai/gpt-oss-20b',
    query: 'openai/gpt-oss-120b',
    translation: 'openai/gpt-oss-20b',
  },
};

type Task = keyof typeof MODELS.gemini;

const MODEL_KEYS = {
  filters: 'AI_FILTER_MODEL',
  fallback: 'AI_FALLBACK_MODEL',
  query: 'AI_QUERY_MODEL',
  translation: 'AI_TRANSLATION_MODEL',
};

export class InvalidModelReply extends Error {}

class GeminiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super('Gemini request failed');
    this.status = status;
  }
}

export const providerStatus = (error: unknown): number | undefined => {
  if (error instanceof GeminiError) return error.status;
  const status: unknown = error instanceof APIError ? error.status : undefined;
  return typeof status === 'number' ? status : undefined;
};

export const canRetry = (error: unknown): boolean => {
  if (error instanceof InvalidModelReply || error instanceof SyntaxError) return true;
  if (error instanceof DOMException && error.name === 'TimeoutError') return true;
  const status = providerStatus(error);
  if (status === undefined) return error instanceof APIError;
  return [400, 404, 413, 422].includes(status) || status >= 500;
};

const setting = (name: string): string | undefined => {
  const value = process.env[name]?.trim();
  return value === '' ? undefined : value;
};

const readProvider = (): keyof typeof MODELS => {
  const provider = setting('AI_PROVIDER')?.toLowerCase() ?? 'gemini';
  if (provider === 'gemini' || provider === 'groq') return provider;
  throw new Error('Unsupported AI_PROVIDER');
};

const readTimeout = (): number => {
  const timeout = Number(setting('AI_TIMEOUT_MS') ?? 9000);
  if (!Number.isInteger(timeout) || timeout < 1000 || timeout > 9500) {
    throw new Error('Invalid AI_TIMEOUT_MS');
  }
  return timeout;
};

const geminiText = (body: unknown): string => {
  if (!isRecord(body) || !Array.isArray(body.candidates)) throw new InvalidModelReply();
  const candidate: unknown = body.candidates[0];
  if (!isRecord(candidate) || !isRecord(candidate.content)) throw new InvalidModelReply();
  if (candidate.finishReason && candidate.finishReason !== 'STOP') throw new InvalidModelReply();
  const parts = candidate.content.parts;
  if (!Array.isArray(parts)) throw new InvalidModelReply();
  return parts.map((part: unknown) =>
    isRecord(part) && part.thought !== true && typeof part.text === 'string' ? part.text : '',
  ).join('').trim();
};

const requestGemini = async (
  model: string,
  system: string,
  text: string,
  json: boolean,
): Promise<string> => {
  const apiKey = setting('GEMINI_API_KEY');
  if (!apiKey) throw new Error('GEMINI_API_KEY is missing');
  const id = model.replace(/^models\//, '');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(id)) throw new Error('Invalid Gemini model');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${id}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { responseMimeType: json ? 'application/json' : 'text/plain' },
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(readTimeout()),
  });
  if (!response.ok) throw new GeminiError(response.status);
  return geminiText(await response.json());
};

const groqOptions = (task: Task, model: string) => {
  switch (task) {
    case 'filters':
      return { temperature: 0, max_completion_tokens: 800, response_format: { type: 'json_object' as const } };
    case 'fallback':
      return {
        temperature: 0,
        max_completion_tokens: 800,
        ...(model.startsWith('openai/gpt-oss-') && { reasoning_effort: 'low' as const }),
      };
    case 'query':
      return { temperature: 0.1, max_completion_tokens: 100 };
    case 'translation':
      return { temperature: 0.1 };
  }
};

const requestGroq = async (
  model: string,
  system: string,
  text: string,
  task: Task,
): Promise<string> => {
  const completion = await getGroqClient().chat.completions.create({
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: text },
    ],
    model,
    ...groqOptions(task, model),
  }, { maxRetries: 0, timeout: readTimeout() });
  if (!Array.isArray(completion.choices)) throw new InvalidModelReply();
  const choice: unknown = completion.choices[0];
  if (!isRecord(choice) || !isRecord(choice.message)) throw new InvalidModelReply();
  const raw = choice.message.content;
  return typeof raw === 'string' ? raw.trim() : '';
};

export const generateText = async (task: Task, system: string, text: string): Promise<string> => {
  const provider = readProvider();
  const model = setting(MODEL_KEYS[task]) ?? setting('AI_MODEL') ?? MODELS[provider][task];
  const result = provider === 'gemini'
    ? await requestGemini(model, system, text, task === 'filters' || task === 'fallback')
    : await requestGroq(model, system, text, task);
  if (!result) throw new InvalidModelReply();
  return result;
};
