import {
  ApplicationConfig,
  provideZonelessChangeDetection,
  provideAppInitializer,
  inject,
  LOCALE_ID
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { KeycloakService } from './core/auth/keycloak.service';
import { authInterceptor } from './core/auth/auth.interceptor';
import { getStoredLanguage, LOCALE_MAP } from './core/i18n/language.util';

import { registerLocaleData } from '@angular/common';
import localeIt from '@angular/common/locales/it';
import localeEn from '@angular/common/locales/en';
import localeEs from '@angular/common/locales/es';

registerLocaleData(localeIt);
registerLocaleData(localeEn);
registerLocaleData(localeEs);

const currentLang = getStoredLanguage();

export const appConfig: ApplicationConfig = {
  providers: [
    // 🚀 Attiva il Change Detection senza Zone.js
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),

    provideTranslateService({ fallbackLang: 'it', lang: currentLang }),
    provideTranslateHttpLoader({ prefix: '/assets/i18n/', suffix: '.json' }),

    // Inizializza Keycloak
    provideAppInitializer(() => {
      const keycloakService = inject(KeycloakService);
      return keycloakService.init().catch((err) => {
        console.error('Errore durante l\'inizializzazione di Keycloak:', err);
        throw err;
      });
    }),

    // Carica le traduzioni prima del primo render, cosi' instant() e' sempre affidabile
    provideAppInitializer(() => {
      const translateService = inject(TranslateService);
      return firstValueFrom(translateService.use(currentLang));
    }),

    // Locale per DatePipe/CurrencyPipe/DecimalPipe, coerente con la lingua scelta
    { provide: LOCALE_ID, useValue: LOCALE_MAP[currentLang] }
  ]
};