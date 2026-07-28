import { Injectable, signal, WritableSignal } from '@angular/core';
import Keycloak, { KeycloakProfile } from 'keycloak-js';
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

  // Profilo Keycloak completo (nome, cognome, email...), caricato in modo
  // asincrono dopo l'autenticazione via loadUserProfile(). Per i dati gia'
  // presenti nel JWT (ruoli, username) usa i getter sincroni piu' sotto.
  readonly userProfile: WritableSignal<KeycloakProfile | null> = signal<KeycloakProfile | null>(null);

  init(): Promise<boolean> {
    if (!this.initPromise) {
      this.initPromise = this.keycloak.init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
      }).then(async (authenticated) => {
        if (authenticated) {
          try {
            const profile = await this.keycloak.loadUserProfile();
            this.userProfile.set(profile);
          } catch (error) {
            console.error('Errore durante il caricamento del profilo utente:', error);
          }
        }
        return authenticated;
      });
    }
    return this.initPromise;
  }

  /**
   * Reindirizza il browser alla pagina di login di Keycloak (tema banca-theme).
   * Il default punta a /post-login, che smista subito in base al ruolo (ADMIN -> area admin,
   * altrimenti dashboard cliente) prima che qualunque pagina venga renderizzata.
   */
  login(redirectUri: string = `${window.location.origin}/post-login`): Promise<void> {
    return this.keycloak.login({ redirectUri });
  }

  logout(redirectUri: string = `${window.location.origin}/login`): Promise<void> {
    this.userProfile.set(null);
    return this.keycloak.logout({ redirectUri });
  }

  /**
   * Cambio password self-service: Keycloak non espone piu' un endpoint REST per
   * questo (rimosso in KEYCLOAK-15395, rischio sicurezza esporre modifica credenziali
   * via API). L'alternativa ufficiale e' la Application Initiated Action: redirect
   * all'auth endpoint con kc_action=UPDATE_PASSWORD, sessione gia' attiva -> Keycloak
   * mostra solo il form di cambio password (tema banca-theme), poi torna su redirectUri
   * con ?kc_action_status=success|cancelled|error.
   */
  changePassword(redirectUri: string = window.location.href): Promise<void> {
    return this.keycloak.login({ redirectUri, action: 'UPDATE_PASSWORD' });
  }

  get authenticated(): boolean {
    return !!this.keycloak.authenticated;
  }

  get token(): string | undefined {
    return this.keycloak.token;
  }

  /** Ruoli realm dell'utente autenticato (es. 'ADMIN', 'EMPLOYEE', 'CUSTOMER'), da realm_access.roles nel JWT. */
  get roles(): string[] {
    return this.keycloak.tokenParsed?.realm_access?.roles ?? [];
  }

  hasRole(role: string): boolean {
    return this.roles.includes(role);
  }

  get username(): string | undefined {
    return this.keycloak.tokenParsed?.['preferred_username'];
  }
}
