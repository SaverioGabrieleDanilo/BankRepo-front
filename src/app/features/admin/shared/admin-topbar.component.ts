import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LogoutButtonComponent } from '../../../shared/components/logout-button/logout-button.component';
import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher.component';

@Component({
  selector: 'app-admin-topbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LogoutButtonComponent, LanguageSwitcherComponent],
  templateUrl: './admin-topbar.component.html',
  styleUrls: ['./admin-topbar.component.scss'],
})
export class AdminTopbarComponent {
  title = input.required<string>();
}
