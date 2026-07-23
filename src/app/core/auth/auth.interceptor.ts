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

  if (!req.url.startsWith(environment.apiUrl) || !keycloakService.token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${keycloakService.token}` },
    }),
  );
};
