import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { UserService } from '../../../core/user/services/user.service';
import { UserResponse, UserStatus, Role, AdminCreateUserRequest } from '../../../core/user/models/user.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';
import { createPaginationState } from '../../../shared/utils';
import { AdminCreateUserModalComponent } from './admin-create-user-modal/admin-create-user-modal.component';

type StatusFilter = 'ALL' | UserStatus;

const SAMPLE_SIZE = 200;
const ROWS_PER_PAGE = 10;

@Component({
  selector: 'app-admin-users',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent, AdminCreateUserModalComponent, TranslatePipe],
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.scss'],
})
export class AdminUsersPage implements OnInit {
  private readonly userService = inject(UserService);
  private readonly translate = inject(TranslateService);

  users = signal<UserResponse[]>([]);
  totalElements = signal(0);
  sampledCount = signal(0);
  loading = signal(true);
  loadError = signal<string | null>(null);
  actionError = signal<string | null>(null);

  searchTerm = signal('');
  statusFilter = signal<StatusFilter>('ALL');
  openMenuId = signal<number | null>(null);

  showAddUserModal = signal(false);
  addUserError = signal<string | null>(null);
  addUserSubmitting = signal(false);

  readonly roleOptions: { label: string; value: Role }[] = [
    { label: 'admin.users.roleOptions.customer', value: 'CUSTOMER' },
    { label: 'admin.users.roleOptions.employee', value: 'EMPLOYEE' },
    { label: 'admin.users.roleOptions.admin', value: 'ADMIN' },
  ];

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

  private pagination = createPaginationState(() => this.filteredUsers(), ROWS_PER_PAGE);
  currentPage = this.pagination.currentPage;
  pagedUsers = this.pagination.pagedItems;
  totalFilteredPages = this.pagination.totalFilteredPages;
  showingRange = this.pagination.showingRange;
  visiblePages = this.pagination.visiblePages;
  goToPage = this.pagination.goToPage;
  prevPage = this.pagination.prevPage;
  nextPage = this.pagination.nextPage;

  isSampleTruncated = computed(() => this.sampledCount() < this.totalElements());

  newToday = computed(() => {
    const today = new Date().toDateString();
    return this.users().filter((user) => new Date(user.createdAt).toDateString() === today).length;
  });

  pendingVerifications = computed(() => this.users().filter((user) => user.registrationStatus === 'PENDING').length);

  readonly filters: { label: string; value: StatusFilter }[] = [
    { label: 'admin.users.filters.all', value: 'ALL' },
    { label: 'admin.users.filters.active', value: 'ACTIVE' },
    { label: 'admin.users.filters.suspended', value: 'SUSPENDED' },
    { label: 'admin.users.filters.blocked', value: 'CLOSED' },
  ];

  readonly statusOptions: { label: string; value: UserStatus }[] = [
    { label: 'admin.users.statusOptions.activate', value: 'ACTIVE' },
    { label: 'admin.users.statusOptions.suspend', value: 'SUSPENDED' },
    { label: 'admin.users.statusOptions.close', value: 'CLOSED' },
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    const status = this.statusFilter();
    const statusParam = status === 'ALL' ? undefined : status;

    this.userService.getPaginated(0, SAMPLE_SIZE, statusParam).subscribe({
      next: (page) => {
        this.users.set(page.content);
        this.totalElements.set(page.totalElements);
        this.sampledCount.set(page.content.length);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(this.translate.instant('admin.users.errors.loadFailed'));
        this.loading.set(false);
      },
    });
  }

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
    this.pagination.resetPage();
  }

  setFilter(filter: StatusFilter): void {
    if (filter === this.statusFilter()) return;
    this.statusFilter.set(filter);
    this.pagination.resetPage();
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
        this.actionError.set(
          this.translate.instant('admin.users.errors.updateStatusFailed', { username: user.username })
        );
      },
    });
  }

  statusPillClass(status: UserStatus): string {
    return { ACTIVE: 'active-pill', SUSPENDED: 'suspended-pill', CLOSED: 'blocked-pill' }[status];
  }

  statusLabel(status: UserStatus): string {
    return {
      ACTIVE: 'admin.users.statusLabels.active',
      SUSPENDED: 'admin.users.statusLabels.suspended',
      CLOSED: 'admin.users.statusLabels.blocked',
    }[status];
  }

  registrationLabel(status: UserResponse['registrationStatus']): string {
    return {
      PENDING: 'admin.users.registrationLabels.pending',
      APPROVED: 'admin.users.registrationLabels.approved',
      REJECTED: 'admin.users.registrationLabels.rejected',
    }[status];
  }

  onAddUser(): void {
    this.addUserError.set(null);
    this.showAddUserModal.set(true);
  }

  closeAddUserModal(): void {
    this.showAddUserModal.set(false);
  }

  onSubmitNewUser(request: AdminCreateUserRequest): void {
    this.addUserError.set(null);
    this.addUserSubmitting.set(true);

    this.userService.create(request).subscribe({
      next: () => {
        this.addUserSubmitting.set(false);
        this.showAddUserModal.set(false);
        this.pagination.resetPage();
        this.load();
      },
      error: (err) => {
        this.addUserSubmitting.set(false);
        this.addUserError.set(
          err?.error?.message ?? this.translate.instant('admin.users.errors.createFailed')
        );
      },
    });
  }
}
