import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { LogoutButtonComponent } from '../../../shared/components/logout-button/logout-button.component';

type AdminSection = 'kpis' | 'users' | 'approvals' | 'accounts' | 'txns';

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
  private readonly translate = inject(TranslateService);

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

  readonly navItems: { key: AdminSection; route: string; icon: string; label: string }[] = [
    { key: 'kpis', route: '/admin/kpis', icon: 'grid_view', label: this.translate.instant('admin.shared.sidebar.dashboard') },
    { key: 'users', route: '/admin/users', icon: 'group', label: this.translate.instant('admin.shared.sidebar.userManagement') },
    { key: 'approvals', route: '/admin/approvals', icon: 'verified_user', label: this.translate.instant('admin.shared.sidebar.accountApprovals') },
    { key: 'accounts', route: '/admin/accounts', icon: 'account_balance', label: this.translate.instant('admin.shared.sidebar.accountManagement') },
    { key: 'txns', route: '/admin/txns', icon: 'analytics', label: this.translate.instant('admin.shared.sidebar.monitoring') },
  ];
}
