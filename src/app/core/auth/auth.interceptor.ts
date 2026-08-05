import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { KeycloakService } from './keycloak.service';
import { environment } from '../../../environments/environment';

/**
 * Attaches the Keycloak access token as a Bearer header, but only to requests
 * going to our backend (environment.apiUrl) — not to Keycloak itself or other hosts.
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
