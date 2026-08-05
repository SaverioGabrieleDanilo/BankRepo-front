import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ADMIN_NAV_ITEMS, AdminSection } from '../admin-nav';

@Component({
  selector: 'app-admin-bottom-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './admin-bottom-nav.component.html',
  styleUrls: ['./admin-bottom-nav.component.scss'],
})
export class AdminBottomNavComponent {
  active = input<AdminSection>('kpis');
  navItems = ADMIN_NAV_ITEMS;
}
