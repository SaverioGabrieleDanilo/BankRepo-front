import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KeycloakService } from './keycloak.service';

/** Rotte riservate al ruolo ADMIN (backend le protegge comunque con @PreAuthorize("hasRole('ADMIN')")). */
export const adminGuard: CanActivateFn = (_route, state) => {
  const keycloakService = inject(KeycloakService);
  const router = inject(Router);

  if (!keycloakService.authenticated) {
    keycloakService.login(`${window.location.origin}${state.url}`);
    return false;
  }

  if (keycloakService.hasRole('ADMIN')) {
    return true;
  }

  return router.parseUrl('/dashboard');
};
