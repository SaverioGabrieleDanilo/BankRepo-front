import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { EMPLOYEE_NAV_TABS } from '../employee-nav';

@Component({
  selector: 'app-employee-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './employee-sidebar.component.html',
  styleUrls: ['./employee-sidebar.component.scss'],
})
export class EmployeeSidebarComponent {
  navTabs = EMPLOYEE_NAV_TABS;
}
