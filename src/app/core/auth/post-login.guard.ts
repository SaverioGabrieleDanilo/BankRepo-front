import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KeycloakService } from './keycloak.service';

/**
 * Default redirectUri target after Keycloak login (see KeycloakService.login()).
 * Renders nothing: it routes immediately based on the role in the JWT, before any
 * page is mounted, so the user lands directly on their own area.
 */
export const postLoginGuard: CanActivateFn = () => {
  const keycloakService = inject(KeycloakService);
  const router = inject(Router);

  let target = '/dashboard';
  if (keycloakService.hasRole('ADMIN')) {
    target = '/admin/kpis';
  } else if (keycloakService.hasRole('EMPLOYEE')) {
    target = '/employee/dashboard';
  }
  return router.parseUrl(target);
};
