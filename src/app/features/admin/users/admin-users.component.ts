import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService, UserResponse, UserStatus, Role, AdminCreateUserRequest } from '../../../core/services/user.service';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

type StatusFilter = 'ALL' | UserStatus;

const PAGE_SIZE = 10;

const EMPTY_NEW_USER: AdminCreateUserRequest = {
  username: '',
  password: '',
  firstName: '',
  lastName: '',
  email: '',
  dateOfBirth: '',
  role: 'CUSTOMER',
};

@Component({
  selector: 'app-admin-users',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent],
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.scss'],
})
export class AdminUsersPage implements OnInit {
  private readonly userService = inject(UserService);

  users = signal<UserResponse[]>([]);
  totalElements = signal(0);
  loading = signal(true);
  loadError = signal<string | null>(null);
  actionError = signal<string | null>(null);

  currentPage = signal(0);
  totalPages = signal(0);

  searchTerm = signal('');
  statusFilter = signal<StatusFilter>('ALL');
  openMenuId = signal<number | null>(null);

  showAddUserModal = signal(false);
  newUserForm = signal<AdminCreateUserRequest>({ ...EMPTY_NEW_USER });
  addUserError = signal<string | null>(null);
  addUserSubmitting = signal(false);
  isNewPasswordVisible = signal(false);

  readonly roleOptions: { label: string; value: Role }[] = [
    { label: 'Customer', value: 'CUSTOMER' },
    { label: 'Employee', value: 'EMPLOYEE' },
    { label: 'Admin', value: 'ADMIN' },
  ];

  // Status filter is applied server-side (see load()) so pagination
  // stays correct; we only filter by search term on the already-loaded page.
  // Order (status then name) comes correct from backend.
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
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Suspended', value: 'SUSPENDED' },
    { label: 'Blocked', value: 'CLOSED' },
  ];

  readonly statusOptions: { label: string; value: UserStatus }[] = [
    { label: 'Activate', value: 'ACTIVE' },
    { label: 'Suspend', value: 'SUSPENDED' },
    { label: 'Close', value: 'CLOSED' },
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    const status = this.statusFilter();
    const statusParam = status === 'ALL' ? undefined : status;

    this.userService.getPaginated(this.currentPage(), PAGE_SIZE, statusParam).subscribe({
      next: (page) => {
        this.users.set(page.content);
        this.totalElements.set(page.totalElements);
        this.totalPages.set(page.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Unable to load users. Please try again later.');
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

  changeStatus(user: UserResponse, status: UserStatus): void {
    this.openMenuId.set(null);
    if (user.status === status) return;

    this.actionError.set(null);
    this.userService.updateStatus(user.id, status).subscribe({
      next: () => {
        this.load();
      },
      error: () => {
        this.actionError.set(`Unable to update the status of ${user.username}.`);
      },
    });
  }

  statusPillClass(status: UserStatus): string {
    return { ACTIVE: 'active-pill', SUSPENDED: 'suspended-pill', CLOSED: 'blocked-pill' }[status];
  }

  statusLabel(status: UserStatus): string {
    return { ACTIVE: 'Active', SUSPENDED: 'Suspended', CLOSED: 'Blocked' }[status];
  }

  registrationLabel(status: UserResponse['registrationStatus']): string {
    return { PENDING: 'Pending approval', APPROVED: 'Approved', REJECTED: 'Rejected' }[status];
  }

  onAddUser(): void {
    this.newUserForm.set({ ...EMPTY_NEW_USER });
    this.addUserError.set(null);
    this.isNewPasswordVisible.set(false);
    this.showAddUserModal.set(true);
  }

  closeAddUserModal(): void {
    this.showAddUserModal.set(false);
  }

  onNewUserFieldInput(field: keyof AdminCreateUserRequest, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.newUserForm.update((form) => ({ ...form, [field]: value }));
  }

  toggleOpenAccount(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.newUserForm.update((form) => ({ ...form, openAccount: checked, initialBalance: checked ? form.initialBalance : undefined }));
  }

  onInitialBalanceInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const parsed = value.trim() ? parseFloat(value.replace(',', '.')) : undefined;
    this.newUserForm.update((form) => ({ ...form, initialBalance: parsed !== undefined && !isNaN(parsed) ? parsed : undefined }));
  }

  toggleNewPasswordVisibility(): void {
    this.isNewPasswordVisible.update((visible) => !visible);
  }

  submitNewUser(event: Event): void {
    event.preventDefault();
    this.addUserError.set(null);
    this.addUserSubmitting.set(true);

    this.userService.create(this.newUserForm()).subscribe({
      next: () => {
        this.addUserSubmitting.set(false);
        this.showAddUserModal.set(false);
        this.currentPage.set(0);
        this.load();
      },
      error: (err) => {
        this.addUserSubmitting.set(false);
        this.addUserError.set(err?.error?.message ?? 'Unable to create the user. Check the information entered and try again.');
      },
    });
  }
}
