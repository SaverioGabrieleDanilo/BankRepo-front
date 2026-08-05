import { Component, ElementRef, HostListener, signal, inject, OnInit, computed, effect, viewChild } from '@angular/core';
import { forkJoin } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { UserService } from '../../../core/user/services/user.service';
import { UserResponse, UserStatus } from '../../../core/user/models/user.model';
import { AccountAdminService } from '../../../core/bank-account/services/bank-account-admin.service';
import { initialsOf } from '../../../shared/utils';
import { EmployeeSidebarComponent } from '../employee-sidebar/employee-sidebar.component';
import { EmployeeTopbarComponent } from '../employee-topbar/employee-topbar.component';
import { EmployeeBottomNavComponent } from '../employee-bottom-nav/employee-bottom-nav.component';

export type CustomerStatus = 'active' | 'blocked' | 'pending';
export type CustomerStatusFilter = CustomerStatus | 'all';

export interface Customer {
  id: number;
  name: string;
  initials: string;
  customerCode: string;
  status: CustomerStatus;
  // Additional data for "View Profile": already comes with GET /api/users, so
  // no dedicated per-user call is needed. GET /api/users/{id} does allow
  // EMPLOYEE now, but reusing the paginated list avoids an extra round trip.
  username: string;
  email: string;
  dateOfBirth: string;
  registrationStatus: UserResponse['registrationStatus'];
  // id del conto bancario PENDING del cliente, se presente (null altrimenti).
  pendingAccountId: number | null;
}

export const STATUS_FILTER_LABELS: Record<CustomerStatusFilter, string> = {
  all: 'employee.users.statusFilters.all',
  active: 'employee.users.statusFilters.active',
  pending: 'employee.users.statusFilters.pending',
  blocked: 'employee.users.statusFilters.blocked',
};

function toCustomerStatus(user: UserResponse, hasPendingAccount: boolean): CustomerStatus {
  // PATCH /users/{id}/registration-status fallisce lato backend (502,
  // dipendenza esterna non disponibile): "pending" riflette qui un conto
  // bancario del cliente in attesa di approvazione, l'unica azione di
  // approvazione realmente funzionante.
  if (hasPendingAccount) return 'pending';
  if (user.status === 'SUSPENDED' || user.status === 'CLOSED') return 'blocked';
  return 'active';
}

@Component({
  selector: 'app-employee-users',
  standalone: true,
  imports: [EmployeeSidebarComponent, EmployeeTopbarComponent, EmployeeBottomNavComponent, TranslatePipe],
  templateUrl: './employee-users.component.html',
  styleUrls: ['./employee-users.component.scss'],
})
export class EmployeeUsersPage implements OnInit {
  private userService = inject(UserService);
  private accountAdminService = inject(AccountAdminService);
  private translate = inject(TranslateService);

  // The backend doesn't expose an aggregate statistics endpoint: totalUsers
  // comes from the page's totalElements field (a real count across all
  // users), while pending/blocked are computed on the loaded page
  // (accurate only if all users fit within a single page).
  totalUsers = signal(0);
  pendingCount = signal(0);
  blockedCount = signal(0);

  isLoading = signal<boolean>(true);
  loadError = signal<string | null>(null);
  actionError = signal<string | null>(null);
  searchTerm = signal<string>('');
  statusFilter = signal<CustomerStatusFilter>('all');
  isFilterMenuOpen = signal(false);
  statusFilterOptions: readonly CustomerStatusFilter[] = ['all', 'active', 'pending', 'blocked'];
  statusFilterLabels = STATUS_FILTER_LABELS;

  customers = signal<Customer[]>([]);
  filteredCustomers = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    return this.customers().filter((c) => {
      const matchesTerm = !term || c.name.toLowerCase().includes(term) || c.customerCode.toLowerCase().includes(term);
      const matchesStatus = status === 'all' || c.status === status;
      return matchesTerm && matchesStatus;
    });
  });

  selectedCustomer = signal<Customer | null>(null);
  viewingProfile = signal(false);
  isActionLoading = signal(false);

  private dialogRef = viewChild<ElementRef<HTMLElement>>('actionSheetDialog');
  private previouslyFocusedEl: HTMLElement | null = null;

  constructor() {
    effect(() => {
      if (this.selectedCustomer()) {
        this.previouslyFocusedEl = document.activeElement as HTMLElement;
        queueMicrotask(() => this.dialogRef()?.nativeElement.focus());
      } else if (this.previouslyFocusedEl) {
        this.previouslyFocusedEl.focus();
        this.previouslyFocusedEl = null;
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isFilterMenuOpen()) {
      this.closeFilterMenu();
    } else if (this.selectedCustomer()) {
      this.closeActions();
    }
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  private loadUsers(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    forkJoin({
      users: this.userService.getPaginated(0, 100),
      accounts: this.accountAdminService.getAccounts(0, 100),
    }).subscribe({
      next: ({ users, accounts }) => {
        const pendingAccountByOwner = new Map<number, number>();
        for (const acc of accounts.content) {
          if (acc.status === 'PENDING' && !pendingAccountByOwner.has(acc.ownerId)) {
            pendingAccountByOwner.set(acc.ownerId, acc.id);
          }
        }
        const mapped = users.content.map((u) =>
          this.toCustomer(u, pendingAccountByOwner.get(u.id) ?? null)
        );
        this.customers.set(mapped);
        this.totalUsers.set(users.totalElements);
        this.pendingCount.set(mapped.filter((c) => c.status === 'pending').length);
        this.blockedCount.set(mapped.filter((c) => c.status === 'blocked').length);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.loadError.set(this.translate.instant('employee.users.errors.loadFailed'));
      },
    });
  }

  private toCustomer(user: UserResponse, pendingAccountId: number | null): Customer {
    const name = `${user.firstName} ${user.lastName}`.trim();
    return {
      id: user.id,
      name,
      initials: initialsOf(name || user.username),
      customerCode: `ID: ${user.id}`,
      status: toCustomerStatus(user, pendingAccountId !== null),
      username: user.username,
      email: user.email,
      dateOfBirth: user.dateOfBirth,
      registrationStatus: user.registrationStatus,
      pendingAccountId,
    };
  }

  onSearchInput(term: string): void {
    this.searchTerm.set(term);
  }

  toggleFilterMenu(): void {
    this.isFilterMenuOpen.update((open) => !open);
  }

  closeFilterMenu(): void {
    this.isFilterMenuOpen.set(false);
  }

  setStatusFilter(status: CustomerStatusFilter): void {
    this.statusFilter.set(status);
    this.closeFilterMenu();
  }

  openActions(customer: Customer): void {
    this.actionError.set(null);
    this.viewingProfile.set(false);
    this.selectedCustomer.set(customer);
  }

  closeActions(): void {
    this.selectedCustomer.set(null);
    this.actionError.set(null);
    this.viewingProfile.set(false);
  }

  showProfile(): void {
    this.viewingProfile.set(true);
  }

  hideProfile(): void {
    this.viewingProfile.set(false);
  }

  approveAccount(customer: Customer): void {
    this.reviewPendingAccount(customer, true);
  }

  rejectAccount(customer: Customer): void {
    this.reviewPendingAccount(customer, false);
  }

  blockUser(customer: Customer): void {
    this.updateUserStatus(customer, 'SUSPENDED');
  }

  unblockUser(customer: Customer): void {
    this.updateUserStatus(customer, 'ACTIVE');
  }

  // PATCH /users/{id}/registration-status non e' utilizzabile (502,
  // dipendenza esterna non disponibile lato backend): l'approvazione qui
  // agisce sul conto bancario in attesa del cliente, tramite lo stesso
  // endpoint gia' funzionante usato dall'Approval Queue.
  private reviewPendingAccount(customer: Customer, approved: boolean): void {
    if (customer.pendingAccountId === null) return;
    this.actionError.set(null);
    this.isActionLoading.set(true);
    this.accountAdminService.approve(customer.pendingAccountId, approved).subscribe({
      next: () => {
        this.isActionLoading.set(false);
        this.closeActions();
        this.loadUsers();
      },
      error: () => {
        this.isActionLoading.set(false);
        this.actionError.set(this.translate.instant('employee.users.errors.updatePendingAccountFailed', { name: customer.name }));
      },
    });
  }

  private updateUserStatus(customer: Customer, status: UserStatus): void {
    this.actionError.set(null);
    this.isActionLoading.set(true);
    this.userService.updateStatus(customer.id, status).subscribe({
      next: (updated) => {
        this.isActionLoading.set(false);
        this.applyUpdatedCustomer(updated);
        this.loadUsers();
      },
      error: () => {
        this.isActionLoading.set(false);
        this.actionError.set(this.translate.instant('employee.users.errors.updateStatusFailed', { name: customer.name }));
      },
    });
  }

  private applyUpdatedCustomer(updated: UserResponse): void {
    const pendingAccountId = this.selectedCustomer()?.pendingAccountId ?? null;
    this.selectedCustomer.set(this.toCustomer(updated, pendingAccountId));
  }
}
