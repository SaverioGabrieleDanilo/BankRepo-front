import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KeycloakService } from './keycloak.service';

/**
 * /employee/* routes: besides being authenticated (authGuard), the user must have
 * the EMPLOYEE or ADMIN realm role — the same criterion used on the backend for the
 * endpoints powering these pages (@PreAuthorize hasAnyRole('EMPLOYEE','ADMIN')).
 * An authenticated CUSTOMER who types the URL by hand is sent back to their dashboard.
 */
export const employeeGuard: CanActivateFn = () => {
  const keycloakService = inject(KeycloakService);
  const router = inject(Router);

  if (keycloakService.hasRole('EMPLOYEE') || keycloakService.hasRole('ADMIN')) {
    return true;
  }

  return router.createUrlTree(['/dashboard']);
};
