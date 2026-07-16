import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AccountAdminService, BankAccountAdmin } from '../../core/services/account-admin.service';
import { KeycloakService } from '../../core/auth/keycloak.service';
import { EMPLOYEE_NAV_TABS } from './employee-nav';

export interface AccountApproval {
  id: number;
  name: string;
  initials: string;
  accountType: string;
  openedToday: boolean;
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}

@Component({
  selector: 'app-employee',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './employee.component.html',
  styleUrls: ['./employee.component.scss'],
})
export class EmployeePage implements OnInit {
  private accountAdminService = inject(AccountAdminService);
  private keycloakService = inject(KeycloakService);

  operatorInitials = computed(() => {
    const profile = this.keycloakService.userProfile();
    if (!profile) return '';
    return initialsOf(`${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || profile.username || '');
  });

  totalPending = signal(0);
  pendingToday = signal(0);

  navTabs = EMPLOYEE_NAV_TABS;

  approvals = signal<AccountApproval[]>([]);
  isLoading = signal<boolean>(true);
  removingIds = signal<Set<number>>(new Set());

  ngOnInit(): void {
    this.loadPendingApprovals();
  }

  private loadPendingApprovals(): void {
    this.isLoading.set(true);
    this.accountAdminService.getAccounts(0, 100).subscribe({
      next: (page) => {
        const today = new Date().toDateString();
        const pending: AccountApproval[] = page.content
          .filter((acc) => acc.status === 'IN_ATTESA')
          .map((acc: BankAccountAdmin) => ({
            id: acc.id,
            name: acc.ownerFullName,
            initials: initialsOf(acc.ownerFullName),
            accountType: acc.iban,
            openedToday: new Date(acc.openingDate).toDateString() === today,
          }));
        this.approvals.set(pending);
        this.totalPending.set(pending.length);
        this.pendingToday.set(pending.filter((a) => a.openedToday).length);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  isRemoving(id: number): boolean {
    return this.removingIds().has(id);
  }

  approve(id: number): void {
    this.resolveApproval(id, true);
  }

  reject(id: number): void {
    this.resolveApproval(id, false);
  }

  private resolveApproval(id: number, approved: boolean): void {
    this.removingIds.update((ids) => new Set(ids).add(id));
    this.accountAdminService.approve(id, approved).subscribe({
      next: () => this.removeFromQueue(id),
      error: () => this.stopRemoving(id),
    });
  }

  private removeFromQueue(id: number): void {
    this.approvals.update((list) => list.filter((a) => a.id !== id));
    this.totalPending.update((n) => Math.max(0, n - 1));
    this.stopRemoving(id);
  }

  private stopRemoving(id: number): void {
    this.removingIds.update((ids) => {
      const next = new Set(ids);
      next.delete(id);
      return next;
    });
  }
}
