import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { initialsOf } from '../employee.utils';

/**
 * Icona hamburger condivisa dalle 4 pagine employee: apre un bottom sheet
 * (stesso pattern visivo del foglio azioni di Users) con l'identita'
 * dell'operatore e Logout. Prima era un'icona puramente decorativa su
 * ognuna delle 4 pagine — estratta qui una sola volta invece di duplicarla
 * (stesso motivo per cui initialsOf() e' stata estratta in employee.utils.ts).
 */
@Component({
  selector: 'app-employee-account-menu',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './employee-account-menu.component.html',
  styleUrls: ['./employee-account-menu.component.scss'],
})
export class EmployeeAccountMenu {
  private keycloakService = inject(KeycloakService);

  isOpen = signal(false);

  operatorName = computed(() => {
    const profile = this.keycloakService.userProfile();
    if (!profile) return '';
    return `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || profile.username || '';
  });

  operatorInitials = computed(() => initialsOf(this.operatorName() || 'Nexus Admin'));

  toggle(): void {
    this.isOpen.update((open) => !open);
  }

  close(): void {
    this.isOpen.set(false);
  }

  logout(): void {
    this.keycloakService.logout();
  }

  changePassword(): void {
    this.close();
    this.keycloakService.changePassword();
  }
}
