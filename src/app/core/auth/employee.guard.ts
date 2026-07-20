import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KeycloakService } from './keycloak.service';

/**
 * Rotte /employee/*: oltre a essere autenticato (authGuard), l'utente deve avere
 * il ruolo realm EMPLOYEE o ADMIN — stesso criterio usato lato backend sugli
 * endpoint che alimentano queste pagine (@PreAuthorize hasAnyRole('EMPLOYEE','ADMIN')).
 * Un CUSTOMER autenticato che digita l'URL a mano viene rimandato alla sua dashboard.
 */
export const employeeGuard: CanActivateFn = () => {
  const keycloakService = inject(KeycloakService);
  const router = inject(Router);

  if (keycloakService.keycloak.hasRealmRole('EMPLOYEE') || keycloakService.keycloak.hasRealmRole('ADMIN')) {
    return true;
  }

  return router.createUrlTree(['/dashboard']);
};
