import { Component, inject } from '@angular/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';

/**
 * Non renderizza piu' un form locale: il login vero avviene sulla pagina di
 * Keycloak (tema banca-theme, stesso aspetto di questa app). Qui si fa solo
 * il redirect - vedi keycloak/themes/banca-theme nel repo backend per la UI
 * effettiva che l'utente vede.
 */
@Component({
  selector: 'app-login',
  imports: [],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class Login {
  private readonly keycloakService = inject(KeycloakService);

  constructor() {
    this.keycloakService.login();
  }
}
