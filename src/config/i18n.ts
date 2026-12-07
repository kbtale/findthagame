import i18n from 'i18next';
import HttpBackend from 'i18next-http-backend';
import { initReactI18next } from 'react-i18next';
import { readStorageString, writeStorageString } from '@/lib/storage';

const SUPPORTED_LANGUAGES = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh', 'ru', 'ar'];
const STORAGE_KEY = 'ftg-language';

const getInitialLanguage = (): string => {
  const stored = readStorageString(STORAGE_KEY);
  if (stored !== null && SUPPORTED_LANGUAGES.includes(stored)) {
    return stored;
  }
  const browserLang =
    typeof navigator !== 'undefined' ? (navigator.language.split('-')[0] ?? 'en') : 'en';
  return SUPPORTED_LANGUAGES.includes(browserLang) ? browserLang : 'en';
};

const applyDocumentLanguage = (lng: string): void => {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.lang = lng;
  document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
};

void i18n
  .use(HttpBackend)
  .use(initReactI18next)
  .init({
    lng: getInitialLanguage(),
    fallbackLng: 'en',
    debug: false,
    interpolation: {
      escapeValue: false,
    },
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
    },
  });

i18n.on('languageChanged', (lng) => {
  writeStorageString(STORAGE_KEY, lng);
  applyDocumentLanguage(lng);
});

applyDocumentLanguage(i18n.language || 'en');

export default i18n;
