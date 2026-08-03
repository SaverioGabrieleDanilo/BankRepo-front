import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-admin-bottom-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './admin-bottom-nav.component.html',
  styleUrls: ['./admin-bottom-nav.component.scss'],
})
export class AdminBottomNavComponent {
  active = input<'kpis' | 'users' | 'approvals' | 'accounts' | 'txns'>('kpis');
}
