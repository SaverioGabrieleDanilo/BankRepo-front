import { Injectable, signal, WritableSignal } from '@angular/core';
import type { KeycloakProfile } from 'keycloak-js';
import { environment } from '../../../environments/environment';

type KeycloakInstance = import('keycloak-js').default;

@Injectable({ providedIn: 'root' })
export class KeycloakService {
  private keycloak: KeycloakInstance | null = null;

  private initPromise?: Promise<boolean>;

  readonly userProfile: WritableSignal<KeycloakProfile | null> = signal<KeycloakProfile | null>(null);

  async init(): Promise<boolean> {
    if (!this.initPromise) {
      this.initPromise = this.initKeycloak();
    }
    return this.initPromise;
  }

  private async initKeycloak(): Promise<boolean> {
    const { default: Keycloak } = await import('keycloak-js');
    this.keycloak = new Keycloak({
      url: environment.keycloak.url,
      realm: environment.keycloak.realm,
      clientId: environment.keycloak.clientId,
    });

    try {
      const authenticated = await this.keycloak.init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
      });
      if (authenticated) {
        try {
          const profile = await this.keycloak.loadUserProfile();
          this.userProfile.set(profile);
        } catch (error) {
          console.error('Errore durante il caricamento del profilo utente:', error);
        }
      }
      return authenticated;
    } catch (err) {
      console.error("Errore durante l'inizializzazione di Keycloak:", err);
      throw err;
    }
  }

  login(redirectUri: string = `${window.location.origin}/post-login`): Promise<void> {
    return this.keycloak!.login({ redirectUri });
  }

  logout(redirectUri: string = `${window.location.origin}/login`): Promise<void> {
    this.userProfile.set(null);
    return this.keycloak!.logout({ redirectUri });
  }

  changePassword(redirectUri: string = window.location.href): Promise<void> {
    return this.keycloak!.login({ redirectUri, action: 'UPDATE_PASSWORD' });
  }

  get authenticated(): boolean {
    return this.keycloak?.authenticated ?? false;
  }

  get token(): string | undefined {
    return this.keycloak?.token;
  }

  get roles(): string[] {
    return this.keycloak?.tokenParsed?.realm_access?.roles ?? [];
  }

  hasRole(role: string): boolean {
    return this.roles.includes(role);
  }

  get username(): string | undefined {
    return this.keycloak?.tokenParsed?.['preferred_username'];
  }
}
