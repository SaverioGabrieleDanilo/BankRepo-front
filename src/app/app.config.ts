import { 
  ApplicationConfig, 
  provideZonelessChangeDetection, 
  provideAppInitializer, 
  inject,
  LOCALE_ID // 1. Importa LOCALE_ID
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { KeycloakService } from './core/auth/keycloak.service';
import { authInterceptor } from './core/auth/auth.interceptor';

import { registerLocaleData } from '@angular/common';
import localeIt from '@angular/common/locales/it';

// Registra i dati del locale italiano
registerLocaleData(localeIt);

export const appConfig: ApplicationConfig = {
  providers: [
    // 🚀 Attiva il Change Detection senza Zone.js
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    
    // Inizializza Keycloak
    provideAppInitializer(() => {
      const keycloakService = inject(KeycloakService);
      return keycloakService.init().catch((err) => {
        console.error('Errore durante l\'inizializzazione di Keycloak:', err);
        throw err;
      });
    }),

    // 2. Aggiungi il provider globale per la lingua italiana
    { provide: LOCALE_ID, useValue: 'it-IT' }
  ]
};