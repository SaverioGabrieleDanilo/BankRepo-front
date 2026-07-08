
// app.config.ts
import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    // 🚀 Attiva il Change Detection senza Zone.js
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient()
  ]
};