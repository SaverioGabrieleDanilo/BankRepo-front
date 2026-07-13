import { Injectable } from '@angular/core';
import Keycloak from 'keycloak-js';
import { environment } from '../../../environments/environment';

/**
 * Wrapper attorno a keycloak-js. init() va chiamato una sola volta, all'avvio
 * dell'app (vedi provideAppInitializer in app.config.ts) — gestisce sia il
 * check-sso silenzioso (utente gia' loggato altrove) sia lo scambio automatico
 * del code PKCE quando l'app viene ricaricata dopo il redirect di Keycloak.
 */
@Injectable({ providedIn: 'root' })
export class KeycloakService {
  readonly keycloak = new Keycloak({
    url: environment.keycloak.url,
    realm: environment.keycloak.realm,
    clientId: environment.keycloak.clientId,
  });

  private initPromise?: Promise<boolean>;

  init(): Promise<boolean> {
    if (!this.initPromise) {
      this.initPromise = this.keycloak.init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
      });
    }
    return this.initPromise;
  }

  /** Reindirizza il browser alla pagina di login di Keycloak (tema banca-theme). */
  login(redirectUri: string = `${window.location.origin}/dashboard`): Promise<void> {
    return this.keycloak.login({ redirectUri });
  }

  logout(redirectUri: string = `${window.location.origin}/login`): Promise<void> {
    return this.keycloak.logout({ redirectUri });
  }

  get authenticated(): boolean {
    return !!this.keycloak.authenticated;
  }

  get token(): string | undefined {
    return this.keycloak.token;
  }
}
