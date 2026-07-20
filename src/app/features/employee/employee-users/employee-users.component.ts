import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UserService, UserResponse } from '../../../core/services/user.service';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { EMPLOYEE_NAV_TABS } from '../employee-nav';

export type CustomerStatus = 'active' | 'blocked' | 'pending';

export interface Customer {
  id: number;
  name: string;
  initials: string;
  customerCode: string;
  status: CustomerStatus;
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('');
}

function toCustomerStatus(user: UserResponse): CustomerStatus {
  if (user.registrationStatus === 'PENDING') return 'pending';
  if (user.status === 'SOSPESO' || user.status === 'CHIUSO') return 'blocked';
  return 'active';
}

@Component({
  selector: 'app-employee-users',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './employee-users.component.html',
  styleUrls: ['./employee-users.component.scss'],
})
export class EmployeeUsersPage implements OnInit {
  private userService = inject(UserService);
  private keycloakService = inject(KeycloakService);

  operatorInitials = computed(() => {
    const profile = this.keycloakService.userProfile();
    if (!profile) return '';
    return initialsOf(`${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || profile.username || '');
  });

  // Il backend non espone un endpoint di statistiche aggregate: totalUsers
  // arriva dal campo totalElements della pagina (conteggio reale su tutti
  // gli utenti), mentre pending/blocked sono calcolati sulla pagina caricata
  // (accurati solo se tutti gli utenti rientrano in una pagina).
  totalUsers = signal(0);
  pendingCount = signal(0);
  blockedCount = signal(0);

  isLoading = signal<boolean>(true);
  searchTerm = signal<string>('');

  customers = signal<Customer[]>([]);
  filteredCustomers = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.customers();
    return this.customers().filter(
      (c) => c.name.toLowerCase().includes(term) || c.customerCode.toLowerCase().includes(term)
    );
  });

  selectedCustomer = signal<Customer | null>(null);

  navTabs = EMPLOYEE_NAV_TABS;

  ngOnInit(): void {
    this.loadUsers();
  }

  private loadUsers(): void {
    this.isLoading.set(true);
    this.userService.getPaginated(0, 100).subscribe({
      next: (page) => {
        const mapped = page.content.map((u) => this.toCustomer(u));
        this.customers.set(mapped);
        this.totalUsers.set(page.totalElements);
        this.pendingCount.set(mapped.filter((c) => c.status === 'pending').length);
        this.blockedCount.set(mapped.filter((c) => c.status === 'blocked').length);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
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
    };
  }

  onSearchInput(term: string): void {
    this.searchTerm.set(term);
  }

  openActions(customer: Customer): void {
    this.selectedCustomer.set(customer);
  }

  closeActions(): void {
    this.selectedCustomer.set(null);
  }

  suspend(customer: Customer): void {
    this.updateStatus(customer.id, 'SOSPESO', 'blocked');
  }

  unblock(customer: Customer): void {
    this.updateStatus(customer.id, 'ATTIVO', 'active');
  }

  private updateStatus(userId: number, backendStatus: 'ATTIVO' | 'SOSPESO', uiStatus: CustomerStatus): void {
    this.userService.updateStatus(userId, backendStatus).subscribe({
      next: () => {
        this.customers.update((list) =>
          list.map((c) => (c.id === userId ? { ...c, status: uiStatus } : c))
        );
        this.blockedCount.set(this.customers().filter((c) => c.status === 'blocked').length);
        this.closeActions();
      },
      error: () => this.closeActions(),
    });
  }
}
