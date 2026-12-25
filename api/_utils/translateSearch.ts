import { generateText, providerStatus } from './ai.js';

const TRANSLATOR_PROMPT = `You are a search query translator for a video game database.
Translate the user's search query to English.
Output ONLY the translated text, nothing else.
If the text is already in English, return it unchanged.
Preserve game names, proper nouns, and abbreviations.`;

const containsNonAscii = (text: string): boolean => {
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) > 127) {
      return true;
    }
  }
  return false;
};

export const needsTranslation = (text: string, uiLanguage: string): boolean => {
  if (text.trim().length === 0) {
    return false;
  }
  if (containsNonAscii(text)) {
    return true;
  }
  return uiLanguage.length > 0 && uiLanguage !== 'en';
};

export const translateToEnglish = async (text: string): Promise<string> => {
  try {
    return await generateText('query', TRANSLATOR_PROMPT, text);
  } catch (error) {
    console.error('Query translation failed', { status: providerStatus(error) });
    return text;
  }
};
