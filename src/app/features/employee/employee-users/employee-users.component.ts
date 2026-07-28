import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { UserService } from '../../../core/user/services/user.service';
import { UserResponse, UserStatus } from '../../../core/user/models/user.model';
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
}

export const STATUS_FILTER_LABELS: Record<CustomerStatusFilter, string> = {
  all: 'All',
  active: 'Active',
  pending: 'Pending',
  blocked: 'Blocked',
};

function toCustomerStatus(user: UserResponse): CustomerStatus {
  if (user.registrationStatus === 'PENDING') return 'pending';
  if (user.status === 'SUSPENDED' || user.status === 'CLOSED') return 'blocked';
  return 'active';
}

@Component({
  selector: 'app-employee-users',
  standalone: true,
  imports: [EmployeeSidebarComponent, EmployeeTopbarComponent, EmployeeBottomNavComponent],
  templateUrl: './employee-users.component.html',
  styleUrls: ['./employee-users.component.scss'],
})
export class EmployeeUsersPage implements OnInit {
  private userService = inject(UserService);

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

  ngOnInit(): void {
    this.loadUsers();
  }

  private loadUsers(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.userService.getPaginated(0, 100).subscribe({
      next: (page) => {
        const mapped = page.content.map((u) => this.toCustomer(u));
        this.customers.set(mapped);
        this.totalUsers.set(page.totalElements);
        this.pendingCount.set(mapped.filter((c) => c.status === 'pending').length);
        this.blockedCount.set(mapped.filter((c) => c.status === 'blocked').length);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.loadError.set('Unable to load the user list. Please try again later.');
      },
    });
  }

  private toCustomer(user: UserResponse): Customer {
    const name = `${user.firstName} ${user.lastName}`.trim();
    return {
      id: user.id,
      name,
      initials: initialsOf(name || user.username),
      customerCode: `ID: ${user.id}`,
      status: toCustomerStatus(user),
      username: user.username,
      email: user.email,
      dateOfBirth: user.dateOfBirth,
      registrationStatus: user.registrationStatus,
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

  approveRegistration(customer: Customer): void {
    this.updateRegistrationStatus(customer, 'APPROVED');
  }

  rejectRegistration(customer: Customer): void {
    this.updateRegistrationStatus(customer, 'REJECTED');
  }

  blockUser(customer: Customer): void {
    this.updateUserStatus(customer, 'SUSPENDED');
  }

  unblockUser(customer: Customer): void {
    this.updateUserStatus(customer, 'ACTIVE');
  }

  private updateRegistrationStatus(customer: Customer, registrationStatus: 'APPROVED' | 'REJECTED'): void {
    this.actionError.set(null);
    this.isActionLoading.set(true);
    this.userService.updateRegistrationStatus(customer.id, registrationStatus).subscribe({
      next: (updated) => {
        this.isActionLoading.set(false);
        this.applyUpdatedCustomer(updated);
        this.loadUsers();
      },
      error: () => {
        this.isActionLoading.set(false);
        this.actionError.set(`Unable to update registration status for ${customer.name}.`);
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
        this.actionError.set(`Unable to update status for ${customer.name}.`);
      },
    });
  }

  private applyUpdatedCustomer(updated: UserResponse): void {
    this.selectedCustomer.set(this.toCustomer(updated));
  }
}
