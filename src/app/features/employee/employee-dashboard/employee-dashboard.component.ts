import { Component, signal, inject, OnInit, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AccountAdminService } from '../../../core/bank-account/services/bank-account-admin.service';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { initialsOf } from '../employee.utils';
import { EmployeeSidebarComponent } from '../employee-sidebar/employee-sidebar.component';
import { EmployeeTopbarComponent } from '../employee-topbar/employee-topbar.component';
import { EmployeeBottomNavComponent } from '../employee-bottom-nav/employee-bottom-nav.component';

export interface RecentActivity {
  id: number;
  customerName: string;
  customerInitials: string;
  description: string;
  timeAgo: string;
  type: string;
}

const TYPE_ICONS: Record<string, string> = {
  DEPOSIT: 'add_circle',
  WITHDRAWAL: 'remove_circle',
  BANK_TRANSFER: 'send',
  INTERNAL_TRANSFER: 'swap_horiz',
};

const REFRESH_INTERVAL_MS = 15000; // keep recent activity current without a manual reload

@Component({
  selector: 'app-employee-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    EmployeeSidebarComponent,
    EmployeeTopbarComponent,
    EmployeeBottomNavComponent,
    TranslatePipe,
  ],
  templateUrl: './employee-dashboard.component.html',
  styleUrls: ['./employee-dashboard.component.scss'],
})
export class EmployeeDashboardPage implements OnInit {
  private accountAdminService = inject(AccountAdminService);
  private transactionService = inject(TransactionService);
  private keycloakService = inject(KeycloakService);
  private destroyRef = inject(DestroyRef);
  private translate = inject(TranslateService);

  operatorFirstName = computed(() => this.keycloakService.userProfile()?.firstName ?? 'Admin');

  pendingApprovalsCount = signal(0);
  recentActivity = signal<RecentActivity[]>([]);
  isLoading = signal<boolean>(true);
  loadError = signal<string | null>(null);

  ngOnInit(): void {
    // Nessun endpoint di risk-scoring/system-health esiste sul backend:
    // qui carichiamo solo i due dati reali disponibili (conti in attesa di
    // approvazione, transazioni recenti). Le card "High Risk" e "System
    // Status" del mockup originale non hanno alcun equivalente lato server
    // e sono state rimosse invece di essere popolate con dati finti.
    this.refresh();

    // Refresh in background so a customer's deposit or new account request
    // shows up here without needing a manual reload.
    interval(REFRESH_INTERVAL_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh());
  }

  private refresh(): void {
    this.accountAdminService.getAccounts(0, 100).subscribe({
      next: (page) => {
        this.pendingApprovalsCount.set(
          page.content.filter((acc) => acc.status === 'PENDING').length
        );
      },
      error: () => this.loadError.set(this.translate.instant('employee.dashboard.errors.loadAccountsFailed')),
    });

    this.transactionService.getAdminTransactions(0, 5).subscribe({
      next: (page) => {
        this.recentActivity.set(
          page.content.map((tx) => {
            const name = tx.payerFullName ?? tx.payeeFullName ?? 'N/D';
            return {
              id: tx.id,
              customerName: name,
              customerInitials: initialsOf(name),
              description: `${tx.type} - ${tx.amount.toFixed(2)} EUR`,
              timeAgo: this.timeAgo(tx.transactionDate),
              type: tx.type,
            };
          })
        );
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.loadError.set(this.translate.instant('employee.dashboard.errors.loadTransactionsFailed'));
      },
    });
  }

  private timeAgo(isoDate: string): string {
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 1) return this.translate.instant('employee.dashboard.relativeTime.now');
    if (minutes < 60) return this.translate.instant('employee.dashboard.relativeTime.minutesAgo', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return this.translate.instant('employee.dashboard.relativeTime.hoursAgo', { count: hours });
    const days = Math.floor(hours / 24);
    return this.translate.instant('employee.dashboard.relativeTime.daysAgo', { count: days });
  }

  typeIcon(type: string): string {
    return TYPE_ICONS[type] ?? 'sync_alt';
  }
}
