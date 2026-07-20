import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { UserService } from '../users/user.service';
import { AccountService } from '../shared/account.service';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

@Component({
  selector: 'app-admin-kpis',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent],
  templateUrl: './admin-kpis.component.html',
  styleUrl: './admin-kpis.component.scss',
})
export class AdminKpisPage implements OnInit {
  private readonly userService = inject(UserService);
  private readonly accountService = inject(AccountService);

  loading = signal(true);
  loadError = signal<string | null>(null);

  activeUsers = signal(0);
  pendingApprovals = signal(0);
  totalManagedAssets = signal(0);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      userStats: this.userService.getStats(),
      accountStats: this.accountService.getStats(),
    }).subscribe({
      next: ({ userStats, accountStats }) => {
        this.activeUsers.set(userStats.activeUsers);
        this.pendingApprovals.set(accountStats.pendingApprovals);
        this.totalManagedAssets.set(accountStats.totalManagedAssets);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossibile caricare le metriche. Riprova più tardi.');
        this.loading.set(false);
      },
    });
  }
}
