import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService } from './user.service';
import { AdminUser, UserStatus } from './user.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

type StatusFilter = 'ALL' | UserStatus;

const PAGE_SIZE = 10;

@Component({
  selector: 'app-admin-users',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent],
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.scss',
})
export class AdminUsersPage implements OnInit {
  private readonly userService = inject(UserService);

  users = signal<AdminUser[]>([]);
  totalElements = signal(0);
  loading = signal(true);
  loadError = signal<string | null>(null);
  actionError = signal<string | null>(null);

  currentPage = signal(0);
  totalPages = signal(0);

  searchTerm = signal('');
  statusFilter = signal<StatusFilter>('ALL');
  openMenuId = signal<number | null>(null);

  // Il filtro per stato è applicato server-side (vedi load()) così la paginazione
  // resta corretta; qui filtriamo solo per il termine di ricerca, sulla pagina già
  // caricata. L'ordine (stato poi nome) arriva già corretto dal backend.
  filteredUsers = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.users();

    return this.users().filter(
      (user) =>
        `${user.firstName} ${user.lastName}`.toLowerCase().includes(term) ||
        user.username.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
    );
  });

  newToday = computed(() => {
    const today = new Date().toDateString();
    return this.users().filter((user) => new Date(user.createdAt).toDateString() === today).length;
  });

  pendingVerifications = computed(() => this.users().filter((user) => user.registrationStatus === 'PENDING').length);

  showingRange = computed(() => {
    if (this.users().length === 0) return { start: 0, end: 0 };
    const start = this.currentPage() * PAGE_SIZE + 1;
    return { start, end: start + this.users().length - 1 };
  });

  visiblePages = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const windowSize = Math.min(5, total);
    let start = Math.max(0, current - Math.floor(windowSize / 2));
    const end = Math.min(total, start + windowSize);
    start = Math.max(0, end - windowSize);
    return Array.from({ length: end - start }, (_, i) => start + i);
  });

  readonly filters: { label: string; value: StatusFilter }[] = [
    { label: 'All Users', value: 'ALL' },
    { label: 'Active', value: 'ATTIVO' },
    { label: 'Suspended', value: 'SOSPESO' },
    { label: 'Blocked', value: 'CHIUSO' },
  ];

  readonly statusOptions: { label: string; value: UserStatus }[] = [
    { label: 'Attiva', value: 'ATTIVO' },
    { label: 'Sospendi', value: 'SOSPESO' },
    { label: 'Chiudi', value: 'CHIUSO' },
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    const status = this.statusFilter();
    const statusParam = status === 'ALL' ? undefined : status;

    this.userService.getUsers(this.currentPage(), PAGE_SIZE, statusParam).subscribe({
      next: (page) => {
        this.users.set(page.content);
        this.totalElements.set(page.totalElements);
        this.totalPages.set(page.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossibile caricare gli utenti. Riprova più tardi.');
        this.loading.set(false);
      },
    });
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages() || page === this.currentPage()) return;
    this.currentPage.set(page);
    this.load();
  }

  prevPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  setFilter(filter: StatusFilter): void {
    if (filter === this.statusFilter()) return;
    this.statusFilter.set(filter);
    this.currentPage.set(0);
    this.load();
  }

  toggleMenu(userId: number): void {
    this.openMenuId.set(this.openMenuId() === userId ? null : userId);
  }

  closeMenu(): void {
    this.openMenuId.set(null);
  }

  changeStatus(user: AdminUser, status: UserStatus): void {
    this.openMenuId.set(null);
    if (user.status === status) return;

    this.actionError.set(null);
    this.userService.changeStatus(user.id, status).subscribe({
      next: (updated) => {
        this.users.update((list) => list.map((u) => (u.id === updated.id ? updated : u)));
      },
      error: () => {
        this.actionError.set(`Impossibile aggiornare lo stato di ${user.username}.`);
      },
    });
  }

  statusPillClass(status: UserStatus): string {
    return { ATTIVO: 'active-pill', SOSPESO: 'suspended-pill', CHIUSO: 'blocked-pill' }[status];
  }

  statusLabel(status: UserStatus): string {
    return { ATTIVO: 'Active', SOSPESO: 'Suspended', CHIUSO: 'Blocked' }[status];
  }

  registrationLabel(status: AdminUser['registrationStatus']): string {
    return { PENDING: 'Pending approval', APPROVED: 'Approved', REJECTED: 'Rejected' }[status];
  }

  onAddUser(): void {
    console.log('Creazione nuovo utente da admin: non ancora implementata.');
  }
}
