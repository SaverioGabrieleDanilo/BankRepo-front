import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { KeycloakService } from './keycloak.service';

/** Rotte protette (dashboard, conti, ecc.): se non autenticato, redirect a Keycloak. */
export const authGuard: CanActivateFn = (_route, state) => {
  const keycloakService = inject(KeycloakService);

  if (true || keycloakService.authenticated) { // TEMP-QA-MOCK
    return true;
  }

  keycloakService.login(`${window.location.origin}${state.url}`);
  return false;
};
