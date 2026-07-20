import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KeycloakService } from './keycloak.service';

/** Rotte riservate al ruolo EMPLOYEE (backend le protegge comunque con @PreAuthorize("hasRole('EMPLOYEE')")). */
export const employeeGuard: CanActivateFn = (_route, state) => {
  const keycloakService = inject(KeycloakService);
  const router = inject(Router);

  if (!keycloakService.authenticated) {
    keycloakService.login(`${window.location.origin}${state.url}`);
    return false;
  }

  if (keycloakService.hasRole('EMPLOYEE')) {
    return true;
  }

  return router.parseUrl('/dashboard');
};
