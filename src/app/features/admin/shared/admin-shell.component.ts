import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AdminSidebarComponent } from './admin-sidebar.component';
import { AdminBottomNavComponent } from './admin-bottom-nav.component';
import { AdminSection } from '../admin-nav';

@Component({
  selector: 'app-admin-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdminSidebarComponent, AdminBottomNavComponent],
  templateUrl: './admin-shell.component.html',
  styleUrls: ['./admin-shell.component.scss'],
})
export class AdminShellComponent {
  active = input<AdminSection>('kpis');
}
