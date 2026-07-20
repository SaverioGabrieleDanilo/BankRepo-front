import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { KeycloakService } from './keycloak.service';
import { environment } from '../../../environments/environment';

/**
 * Allega l'access token Keycloak come Bearer solo alle richieste verso il
 * nostro backend (environment.apiUrl) — non verso Keycloak stesso o altri host.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const keycloakService = inject(KeycloakService);

  // LOG DI DEBUG
  console.log('--- DEBUG INTERCEPTOR ---');
  console.log('1. Richiesta URL:', req.url);
  console.log('2. Environment API URL:', environment.apiUrl);
  console.log('3. La URL inizia con apiUrl?:', req.url.startsWith(environment.apiUrl));
  console.log('4. Token presente?:', !!keycloakService.token);
  console.log('5. Valore del Token:', keycloakService.token);
  console.log('------------------------');

  if (!req.url.startsWith(environment.apiUrl) || !keycloakService.token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${keycloakService.token}` },
    }),
  );
};
