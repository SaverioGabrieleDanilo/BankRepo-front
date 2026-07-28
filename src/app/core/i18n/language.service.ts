import { Injectable } from '@angular/core';
import { AppLang, SUPPORTED_LANGS, getStoredLanguage, setStoredLanguage } from './language.util';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  readonly supportedLangs = SUPPORTED_LANGS;

  get currentLang(): AppLang {
    return getStoredLanguage();
  }

  /** Persists the choice and reloads so LOCALE_ID (date/currency formatting) picks it up too. */
  switchLanguage(lang: AppLang): void {
    if (lang === this.currentLang) return;
    setStoredLanguage(lang);
    window.location.reload();
  }
}
