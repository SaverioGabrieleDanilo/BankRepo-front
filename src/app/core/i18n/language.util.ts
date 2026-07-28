export const SUPPORTED_LANGS = ['it', 'en', 'es'] as const;
export type AppLang = (typeof SUPPORTED_LANGS)[number];

export const LOCALE_MAP: Record<AppLang, string> = {
  it: 'it-IT',
  en: 'en-US',
  es: 'es-ES',
};

const STORAGE_KEY = 'appLang';

function isSupportedLang(value: string | null): value is AppLang {
  return !!value && (SUPPORTED_LANGS as readonly string[]).includes(value);
}

export function getStoredLanguage(): AppLang {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (isSupportedLang(stored)) return stored;

  const browserLang = navigator.language?.slice(0, 2) ?? null;
  if (isSupportedLang(browserLang)) return browserLang;

  return 'it';
}

export function setStoredLanguage(lang: AppLang): void {
  localStorage.setItem(STORAGE_KEY, lang);
}
