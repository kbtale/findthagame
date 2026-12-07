import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getGroqClient } from './_utils/groqClient.js';
import { handlePreflightAndMethod, isRecord } from './_utils/http.js';

const MAX_TRANSLATE_LENGTH = 8000;

const LANGUAGE_MAP: Record<string, string> = {
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  ja: 'Japanese',
  ko: 'Korean',
  zh: 'Chinese',
  ru: 'Russian',
  ar: 'Arabic',
};

const resolveLanguageName = (targetLang: unknown): string | null => {
  const code = targetLang === undefined ? 'es' : targetLang;
  if (typeof code !== 'string') {
    return null;
  }
  const normalized = code.trim().toLowerCase();
  if (!Object.hasOwn(LANGUAGE_MAP, normalized)) {
    return null;
  }
  return LANGUAGE_MAP[normalized] ?? null;
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handlePreflightAndMethod(req, res, 'POST')) {
    return;
  }

  if (!isRecord(req.body) || typeof req.body.text !== 'string') {
    res.status(400).json({ error: 'No text provided' });
    return;
  }

  const trimmedText = req.body.text.trim();
  if (trimmedText.length === 0 || trimmedText.length > MAX_TRANSLATE_LENGTH) {
    res.status(400).json({ error: 'Invalid text length' });
    return;
  }

  const languageName = resolveLanguageName(req.body.targetLang);
  if (languageName === null) {
    res.status(400).json({ error: 'Unsupported target language' });
    return;
  }

  try {
    const groq = getGroqClient();
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are a translator API. Translate the user input into ${languageName}. Output ONLY the translated text. No pleasantries, no quotes.`,
        },
        {
          role: 'user',
          content: trimmedText,
        },
      ],
      model: 'openai/gpt-oss-20b',
      temperature: 0.1,
    });

    const translatedText = completion.choices[0]?.message.content ?? '';
    res.status(200).json({ translatedText });
  } catch (error) {
    console.error('Translation endpoint error:', error);
    res.status(500).json({ error: 'Translation failed' });
  }
}
