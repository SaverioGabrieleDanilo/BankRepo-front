import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { EMPLOYEE_NAV_TABS } from '../employee-nav';

@Component({
  selector: 'app-employee-bottom-nav',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './employee-bottom-nav.component.html',
  styleUrls: ['./employee-bottom-nav.component.scss'],
})
export class EmployeeBottomNavComponent {
  navTabs = EMPLOYEE_NAV_TABS;
}
