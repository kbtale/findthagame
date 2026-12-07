import { getGroqClient } from './groqClient.js';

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
    const groq = getGroqClient();
    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: TRANSLATOR_PROMPT },
        { role: 'user', content: text },
      ],
      model: 'openai/gpt-oss-120b',
      temperature: 0.1,
      max_completion_tokens: 100,
    });

    const translated = completion.choices[0]?.message.content?.trim();
    return translated && translated.length > 0 ? translated : text;
  } catch (error) {
    console.error('Translation error:', error);
    return text;
  }
};
