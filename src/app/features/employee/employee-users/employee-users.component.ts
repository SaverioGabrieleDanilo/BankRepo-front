import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UserService, UserResponse } from '../../../core/services/user.service';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { EMPLOYEE_NAV_TABS } from '../employee-nav';
import { initialsOf } from '../employee.utils';
import { EmployeeAccountMenu } from '../employee-account-menu/employee-account-menu.component';
import { EmployeeSidebarComponent } from '../employee-sidebar/employee-sidebar.component';

export type CustomerStatus = 'active' | 'blocked' | 'pending';
export type CustomerStatusFilter = CustomerStatus | 'all';

export interface Customer {
  id: number;
  name: string;
  initials: string;
  customerCode: string;
  status: CustomerStatus;
  // Dati aggiuntivi per "View Profile": arrivano gia' con GET /api/utenti, nessuna
  // chiamata dedicata — GET /api/utenti/{id} oggi risponde 403 a un EMPLOYEE che
  // non sia anche proprietario o ADMIN, quindi una fetch singola fallirebbe.
  username: string;
  email: string;
  dateOfBirth: string;
  registrationStatus: UserResponse['registrationStatus'];
}

export const STATUS_FILTER_LABELS: Record<CustomerStatusFilter, string> = {
  all: 'Tutti',
  active: 'Attivi',
  pending: 'In attesa',
  blocked: 'Bloccati',
};

function toCustomerStatus(user: UserResponse): CustomerStatus {
  if (user.registrationStatus === 'PENDING') return 'pending';
  if (user.status === 'SOSPESO' || user.status === 'CHIUSO') return 'blocked';
  return 'active';
}

@Component({
  selector: 'app-employee-users',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, EmployeeAccountMenu, EmployeeSidebarComponent],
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

  navTabs = EMPLOYEE_NAV_TABS;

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
        this.loadError.set('Impossibile caricare l\'elenco utenti. Riprova più tardi.');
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

  suspend(customer: Customer): void {
    this.updateStatus(customer.id, 'SOSPESO', 'blocked');
  }

  unblock(customer: Customer): void {
    this.updateStatus(customer.id, 'ATTIVO', 'active');
  }

  private updateStatus(userId: number, backendStatus: 'ATTIVO' | 'SOSPESO', uiStatus: CustomerStatus): void {
    this.actionError.set(null);
    this.userService.updateStatus(userId, backendStatus).subscribe({
      next: () => {
        this.customers.update((list) =>
          list.map((c) => (c.id === userId ? { ...c, status: uiStatus } : c))
        );
        this.blockedCount.set(this.customers().filter((c) => c.status === 'blocked').length);
        this.closeActions();
      },
      // Il foglio azioni resta aperto in modo che l'operatore veda l'errore e possa
      // ritentare, invece di chiuderlo in silenzio come prima.
      error: () => this.actionError.set('Operazione non riuscita. Riprova.'),
    });
  }
}
