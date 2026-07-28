import { Component, inject, input } from '@angular/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';

@Component({
  selector: 'app-logout-button',
  standalone: true,
  template: `
    <button type="button" class="logout-icon-btn" [class]="variant()" (click)="handleLogout()" aria-label="Logout" title="Logout">
      <span class="material-symbols-outlined" aria-hidden="true">logout</span>
    </button>
  `,
  styles: [`
    .logout-icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: none;
      background: transparent;
      cursor: pointer;
      color: inherit;
      padding: 0;
    }
  `],
})
export class LogoutButtonComponent {
  private readonly keycloakService = inject(KeycloakService);

  /** Classe CSS opzionale per adattare le dimensioni/colori al contesto in cui viene inserito. */
  variant = input<string>('');

  handleLogout(): void {
    if (confirm('Sei sicuro di voler effettuare il logout?')) {
      this.keycloakService.logout();
    }
  }
}
