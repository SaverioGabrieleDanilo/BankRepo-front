import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';

/**
 * No longer renders a local form: the actual login happens on the
 * Keycloak page (banca-theme, same look as this app). This just does
 * the redirect - see keycloak/themes/banca-theme in the backend repo for the
 * actual UI the user sees.
 */
@Component({
  selector: 'app-login',
  imports: [TranslatePipe],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class Login {
  private readonly keycloakService = inject(KeycloakService);

  constructor() {
    this.keycloakService.login();
  }
}
