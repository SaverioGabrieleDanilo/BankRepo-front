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

  // 1. Definiamo un Signal per memorizzare il profilo utente (nullo all'inizio)
  readonly userProfile: WritableSignal<KeycloakProfile | null> = signal<KeycloakProfile | null>({
    firstName: 'James',
    lastName: 'Nexus',
    username: 'james.nexus',
  } as KeycloakProfile); // TEMP-QA-MOCK

  init(): Promise<boolean> {
    if (!this.initPromise) {
      this.initPromise = this.keycloak.init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
      }).then(async (authenticated) => {
        // 2. Se l'utente è autenticato, carichiamo i suoi dati di profilo
        if (authenticated) {
          try {
            const profile = await this.keycloak.loadUserProfile();
            this.userProfile.set(profile); // Salviamo i dati nel Signal
          } catch (error) {
            console.error('Errore durante il caricamento del profilo utente:', error);
          }
        }
        return authenticated;
      });
    }
    return this.initPromise;
  }

  /** Reindirizza il browser alla pagina di login di Keycloak (tema banca-theme). */
  login(redirectUri: string = `${window.location.origin}/dashboard`): Promise<void> {
    return this.keycloak.login({ redirectUri });
  }

  logout(redirectUri: string = `${window.location.origin}/login`): Promise<void> {
    // Prima di sloggare, puliamo lo stato del Signal
    this.userProfile.set(null);
    return this.keycloak.logout({ redirectUri });
  }

  get authenticated(): boolean {
    return !!this.keycloak.authenticated;
  }

  get token(): string | undefined {
    return this.keycloak.token;
  }
}