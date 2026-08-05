import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { LogoutButtonComponent } from '../../../shared/components/logout-button/logout-button.component';
import { ADMIN_NAV_ITEMS, AdminSection } from '../admin-nav';

// Esclude i ruoli tecnici che Keycloak aggiunge sempre al JWT (offline_access,
// uma_authorization, default-roles-<realm>) — nella card profilo interessa solo
// il ruolo di business (ADMIN/EMPLOYEE/CUSTOMER).
const BUSINESS_ROLES = ['ADMIN', 'EMPLOYEE', 'CUSTOMER'];

@Component({
  selector: 'app-admin-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LogoutButtonComponent, TranslatePipe],
  templateUrl: './admin-sidebar.component.html',
  styleUrls: ['./admin-sidebar.component.scss'],
})
export class AdminSidebarComponent {
  private readonly keycloakService = inject(KeycloakService);

  active = input<AdminSection>('kpis');

  username = this.keycloakService.username ?? 'Admin';
  role = this.keycloakService.roles.filter((r) => BUSINESS_ROLES.includes(r)).join(', ') || 'ADMIN';

  initials = computed(() => {
    const profile = this.keycloakService.userProfile();
    if (profile?.firstName && profile?.lastName) {
      return (profile.firstName[0] + profile.lastName[0]).toUpperCase();
    }
    return this.username.slice(0, 2).toUpperCase();
  });

  navItems = ADMIN_NAV_ITEMS;
}
