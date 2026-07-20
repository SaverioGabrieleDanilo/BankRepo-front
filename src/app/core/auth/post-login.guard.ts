import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KeycloakService } from './keycloak.service';

/**
 * Target del redirectUri di default dopo il login Keycloak (vedi KeycloakService.login()).
 * Non renderizza nulla: smista subito in base al ruolo nel JWT, prima che qualunque
 * pagina venga montata, così l'utente atterra direttamente sulla sua area.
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
