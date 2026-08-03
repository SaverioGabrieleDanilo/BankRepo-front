import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { initialsOf } from '../employee.utils';
import { EmployeeAccountMenu } from '../employee-account-menu/employee-account-menu.component';
import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher.component';

@Component({
  selector: 'app-employee-topbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmployeeAccountMenu, LanguageSwitcherComponent, TranslatePipe],
  templateUrl: './employee-topbar.component.html',
  styleUrls: ['./employee-topbar.component.scss'],
})
export class EmployeeTopbarComponent {
  private keycloakService = inject(KeycloakService);

  operatorInitials = computed(() => {
    const profile = this.keycloakService.userProfile();
    if (!profile) return '';
    return initialsOf(`${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || profile.username || '');
  });
}
