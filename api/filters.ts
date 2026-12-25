import type { VercelRequest, VercelResponse } from '@vercel/node';
import { APIError } from 'groq-sdk';
import type { SearchFilters } from '../src/models/SearchFilters.js';
import { buildCatalogPrompt, normalizeExtractedFilters } from './_utils/filterCatalog.js';
import { getGroqClient } from './_utils/groqClient.js';
import { handlePreflightAndMethod, isRecord } from './_utils/http.js';
import { needsTranslation, translateToEnglish } from './_utils/translateSearch.js';

export const SYSTEM_PROMPT = `You extract search filters for a video game database (IGDB) from a user's fuzzy memory of a game.

User input may be written in any language; reason in that language but always output English catalog names and English search keywords.

Available options (use ONLY these IDs):
${buildCatalogPrompt()}

Rules:
1. Extract a field ONLY when the text gives clear evidence. It is better to omit a field than to guess.
2. platformIds: an array of platform IDs the user might have played on. WHENEVER the platform is not exact, include the whole family so nothing is missed. If the user names one exact machine ("PS2", "Game Boy Advance") return just that one ID. If the user names a family or brand without a model ("a PlayStation", "my Xbox", "the Nintendo", "a Sega console") return every ID in that family. If they name a family and a year or era, return the whole family ("PlayStation in 2009" -> PS1, PS2, PS3, PSP and every other PlayStation id). Never return more than one family unless the text supports it.
3. yearRange: use it only when the user mentions when they played or when it came out, and keep it LOOSE. "I played it in 2009" means it can only have come out up to 2009, so return [1970, 2009]. "I played it around 2009" -> [2000, 2012]. A decade ("in the 90s") -> [1990, 1999]. "early 2000s" -> [2000, 2005], "mid 2000s" -> [2003, 2007], "late 90s" -> [1995, 1999]. Only narrow to the exact release year when the user explicitly states it ("it came out in 1998" -> [1998, 1998]). Use integers only.
4. genreIds / themeIds: array of IDs for every matching genre/theme (e.g. "survival horror" -> horror theme + survival theme).
5. developerName: studio or publisher name exactly as written by the user.
6. categoryId / statusId: only if the user explicitly describes a remaster, remake, DLC, beta, cancelled game, etc.
7. minRating: only when the user says the game was famous or highly rated; value is 0-100 (e.g. "very popular" -> 70).
8. search: English keywords for the game's name OR distinctive plot/character/mechanic words from the description, MAX 10 words. Never put platform, genre, year or developer information in the search field.
9. Include only fields with clear evidence; omit everything else.
10. When "Current active filters" are provided, treat the user message as a follow-up clue: keep existing filters that still apply, add or narrow filters from the new clue, and replace a field only when the clue contradicts it.

Respond with ONLY a JSON object (no markdown, no code fences) using this shape, omitting fields that do not apply:
{
  "search": "english keywords",
  "platformIds": [<ids>],
  "yearRange": [<from year>, <to year>],
  "genreIds": [<ids>],
  "themeIds": [<ids>],
  "gameModeId": <id>,
  "perspectiveId": <id>,
  "categoryId": <id>,
  "statusId": <id>,
  "developerName": "Studio Name",
  "minRating": <0-100>
}`;

const PRIMARY_MODEL = 'openai/gpt-oss-120b';
const BACKUP_MODEL = 'openai/gpt-oss-20b';

class InvalidModelReply extends Error {}

const readModelReply = (completion: unknown): SearchFilters => {
  if (!isRecord(completion) || !Array.isArray(completion.choices)) throw new InvalidModelReply();
  const choice: unknown = completion.choices[0];
  if (!isRecord(choice) || !isRecord(choice.message)) throw new InvalidModelReply();
  const raw = choice.message.content;
  if (typeof raw !== 'string') throw new InvalidModelReply();
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed)) throw new InvalidModelReply();
  const filters = normalizeExtractedFilters(parsed);
  if (Object.keys(filters).length === 0) throw new InvalidModelReply();
  return filters;
};

const extractFilters = async (
  userMessage: string,
  model: typeof PRIMARY_MODEL | typeof BACKUP_MODEL,
): Promise<SearchFilters> => {
  const completion = await getGroqClient().chat.completions.create({
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userMessage },
    ],
    model,
    temperature: 0,
    max_completion_tokens: 800,
    ...(model === PRIMARY_MODEL
      ? { response_format: { type: 'json_object' as const } }
      : { reasoning_effort: 'low' as const }),
  }, { maxRetries: 0, timeout: 10000 });

  return readModelReply(completion);
};

const providerStatus = (error: unknown): number | undefined => {
  const status: unknown = error instanceof APIError ? error.status : undefined;
  return typeof status === 'number' ? status : undefined;
};

const canRetry = (error: unknown): boolean => {
  if (error instanceof InvalidModelReply || error instanceof SyntaxError) return true;
  if (!(error instanceof APIError)) return false;
  const status = providerStatus(error);
  return status === undefined || [400, 404, 413, 422].includes(status) || status >= 500;
};

const readClues = async (userMessage: string): Promise<SearchFilters> => {
  try {
    return await extractFilters(userMessage, PRIMARY_MODEL);
  } catch (error) {
    if (!canRetry(error)) throw error;
    console.warn('Retrying filter extraction', { model: PRIMARY_MODEL, status: providerStatus(error) });
    return await extractFilters(userMessage, BACKUP_MODEL);
  }
};

const parseFilterRequest = (
  body: unknown,
): {
  description: string;
  uiLanguage: string;
  currentFilters: Record<string, unknown> | null;
} | null => {
  if (!isRecord(body) || typeof body.description !== 'string') {
    return null;
  }
  const description = body.description.trim().slice(0, 2000);
  if (description.length === 0) {
    return null;
  }
  const uiLanguage = typeof body.uiLanguage === 'string' ? body.uiLanguage : 'en';
  const normalizedCurrent = isRecord(body.currentFilters)
    ? normalizeExtractedFilters(body.currentFilters)
    : null;
  const currentFilters =
    normalizedCurrent !== null && Object.keys(normalizedCurrent).length > 0
      ? (normalizedCurrent as Record<string, unknown>)
      : null;
  return { description, uiLanguage, currentFilters };
};

export const buildFilterUserMessage = (
  text: string,
  currentFilters: Record<string, unknown> | null,
): string => {
  if (currentFilters === null || Object.keys(currentFilters).length === 0) {
    return text;
  }
  return `Current active filters (JSON): ${JSON.stringify(currentFilters)}\n\nFollow-up clue to refine the search:\n${text}`;
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflightAndMethod(req, res, 'POST')) {
    return;
  }

  const parsed = parseFilterRequest(req.body);
  if (parsed === null) {
    res.status(400).json({ error: 'No description provided' });
    return;
  }

  try {
    const text = needsTranslation(parsed.description, parsed.uiLanguage)
      ? await translateToEnglish(parsed.description)
      : parsed.description;

    const userMessage = buildFilterUserMessage(text, parsed.currentFilters);
    const filters = await readClues(userMessage);
    res.status(200).json({ filters, search: filters.search ?? '' });
  } catch (error) {
    const status = providerStatus(error);
    console.error('Filter extraction failed', { status, type: error instanceof Error ? error.name : 'unknown' });
    if (status === 429) {
      res.status(429).json({ error: 'Description search rate limited' });
      return;
    }
    if (error instanceof InvalidModelReply || error instanceof SyntaxError) {
      res.status(502).json({ error: 'Invalid filter response' });
      return;
    }
    res.status(503).json({ error: 'Description search unavailable' });
  }
}
