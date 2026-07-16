import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AccountAdminService } from '../../../core/services/account-admin.service';
import { TransactionService } from '../../../core/services/transaction.service';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { EMPLOYEE_NAV_TABS } from '../employee-nav';

export interface RecentActivity {
  id: number;
  customerName: string;
  customerInitials: string;
  description: string;
  timeAgo: string;
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('');
}

function timeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'adesso';
  if (minutes < 60) return `${minutes}m fa`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h fa`;
  const days = Math.floor(hours / 24);
  return `${days}g fa`;
}

@Component({
  selector: 'app-employee-dashboard',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './employee-dashboard.component.html',
  styleUrls: ['./employee-dashboard.component.scss'],
})
export class EmployeeDashboardPage implements OnInit {
  private accountAdminService = inject(AccountAdminService);
  private transactionService = inject(TransactionService);
  private keycloakService = inject(KeycloakService);

  operatorFirstName = computed(() => this.keycloakService.userProfile()?.firstName ?? 'Admin');

  pendingApprovalsCount = signal(0);
  recentActivity = signal<RecentActivity[]>([]);
  isLoading = signal<boolean>(true);

  navTabs = EMPLOYEE_NAV_TABS;

  ngOnInit(): void {
    // Nessun endpoint di risk-scoring/system-health esiste sul backend:
    // qui carichiamo solo i due dati reali disponibili (conti in attesa di
    // approvazione, transazioni recenti). Le card "High Risk" e "System
    // Status" del mockup originale non hanno alcun equivalente lato server
    // e sono state rimosse invece di essere popolate con dati finti.
    this.accountAdminService.getAccounts(0, 100).subscribe({
      next: (page) => {
        this.pendingApprovalsCount.set(
          page.content.filter((acc) => acc.status === 'IN_ATTESA').length
        );
      },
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
              timeAgo: timeAgo(tx.transactionDate),
            };
          })
        );
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }
}
