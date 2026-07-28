import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AccountAdminService } from '../../../core/bank-account/services/bank-account-admin.service';
import { BankAccountAdmin, DepositType } from '../../../core/bank-account/models/bank-account-admin.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

const SAMPLE_SIZE = 200;
const ROWS_PER_PAGE = 10;

@Component({
  selector: 'app-admin-accounts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent, TranslatePipe],
  templateUrl: './admin-accounts.component.html',
  styleUrls: ['./admin-accounts.component.scss'],
})
export class AdminAccountsPage implements OnInit {
  private readonly accountService = inject(AccountAdminService);
  private readonly translate = inject(TranslateService);

  loading = signal(true);
  loadError = signal<string | null>(null);
  actionError = signal<string | null>(null);
  toastMessage = signal<string | null>(null);
  pendingIds = signal<Set<number>>(new Set());
  private toastTimeout?: ReturnType<typeof setTimeout>;

  searchTerm = signal('');

  txnModalMode = signal<'deposit' | 'withdraw' | null>(null);
  txnAccount = signal<BankAccountAdmin | null>(null);
  txnSubmitting = signal(false);
  txnError = signal<string | null>(null);

  accounts = signal<BankAccountAdmin[]>([]);
  totalElements = signal(0);
  sampledCount = signal(0);

  activeAccounts = computed(() => this.accounts().filter((a) => a.status === 'ACTIVE'));
  manageableAccounts = computed(() => this.accounts().filter((a) => a.status !== 'PENDING'));
  totalManagedAssets = computed(() => this.activeAccounts().reduce((sum, a) => sum + a.balance, 0));
  isSampleTruncated = computed(() => this.sampledCount() < this.totalElements());

  currentPage = signal(0);

  // Search term applied client-side on top of the loaded sample (same pattern as admin-users).
  filteredAccounts = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.manageableAccounts();

    return this.manageableAccounts().filter(
      (account) =>
        account.ownerFullName.toLowerCase().includes(term) ||
        account.ownerUsername.toLowerCase().includes(term) ||
        account.iban.toLowerCase().includes(term)
    );
  });

  pagedAccounts = computed(() => {
    const start = this.currentPage() * ROWS_PER_PAGE;
    return this.filteredAccounts().slice(start, start + ROWS_PER_PAGE);
  });

  totalFilteredPages = computed(() => Math.max(1, Math.ceil(this.filteredAccounts().length / ROWS_PER_PAGE)));

  showingRange = computed(() => {
    const shown = this.pagedAccounts().length;
    if (shown === 0) return { start: 0, end: 0 };
    const start = this.currentPage() * ROWS_PER_PAGE + 1;
    return { start, end: start + shown - 1 };
  });

  visiblePages = computed(() => {
    const total = this.totalFilteredPages();
    const current = this.currentPage();
    const windowSize = Math.min(5, total);
    let start = Math.max(0, current - Math.floor(windowSize / 2));
    const end = Math.min(total, start + windowSize);
    start = Math.max(0, end - windowSize);
    return Array.from({ length: end - start }, (_, i) => start + i);
  });

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
    this.currentPage.set(0);
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalFilteredPages() || page === this.currentPage()) return;
    this.currentPage.set(page);
  }

  prevPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.accountService.getAccounts(0, SAMPLE_SIZE).subscribe({
      next: (page) => {
        this.accounts.set(page.content);
        this.totalElements.set(page.totalElements);
        this.sampledCount.set(page.content.length);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(this.translate.instant('admin.accounts.errors.loadFailed'));
        this.loading.set(false);
      },
    });
  }

  changeStatus(account: BankAccountAdmin, status: 'ACTIVE' | 'CLOSED'): void {
    this.actionError.set(null);
    this.pendingIds.update((ids) => new Set(ids).add(account.id));

    this.accountService.changeStatus(account.id, status).subscribe({
      next: () => {
        this.pendingIds.update((ids) => {
          const next = new Set(ids);
          next.delete(account.id);
          return next;
        });
        this.showToast(
          this.translate.instant(
            status === 'ACTIVE' ? 'admin.accounts.toast.reactivated' : 'admin.accounts.toast.closed',
            { name: account.ownerFullName }
          )
        );
        this.load();
      },
      error: () => {
        this.actionError.set(this.translate.instant('admin.accounts.errors.updateStatusFailed', { name: account.ownerFullName }));
        this.pendingIds.update((ids) => {
          const next = new Set(ids);
          next.delete(account.id);
          return next;
        });
      },
    });
  }

  isBusy(id: number): boolean {
    return this.pendingIds().has(id);
  }

  openDeposit(account: BankAccountAdmin): void {
    this.txnAccount.set(account);
    this.txnModalMode.set('deposit');
    this.txnError.set(null);
  }

  openWithdraw(account: BankAccountAdmin): void {
    this.txnAccount.set(account);
    this.txnModalMode.set('withdraw');
    this.txnError.set(null);
  }

  closeTxnModal(): void {
    this.txnModalMode.set(null);
    this.txnAccount.set(null);
    this.txnError.set(null);
  }

  confirmDeposit(event: Event, amountInput: string, depositTypeInput: string, itemsCountInput: string, description: string): void {
    event.preventDefault();
    const account = this.txnAccount();
    if (!account) return;

    const amount = parseFloat(amountInput?.replace(',', '.'));
    if (isNaN(amount) || amount < 0.01) {
      this.txnError.set(this.translate.instant('admin.accounts.errors.invalidAmount'));
      return;
    }

    const itemsCount = parseInt(itemsCountInput, 10);
    if (isNaN(itemsCount) || itemsCount < 1) {
      this.txnError.set(this.translate.instant('admin.accounts.errors.invalidItemsCount'));
      return;
    }

    this.txnSubmitting.set(true);
    this.txnError.set(null);
    this.accountService
      .deposit({
        iban: account.iban,
        amount,
        depositType: depositTypeInput as DepositType,
        itemsCount,
        description: description?.trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.txnSubmitting.set(false);
          this.showToast(this.translate.instant('admin.accounts.toast.depositRegistered', { name: account.ownerFullName }));
          this.closeTxnModal();
          this.load();
        },
        error: (err) => {
          this.txnSubmitting.set(false);
          this.txnError.set(err?.error?.message ?? this.translate.instant('admin.accounts.errors.depositFailed'));
        },
      });
  }

  confirmWithdraw(event: Event, amountInput: string, description: string): void {
    event.preventDefault();
    const account = this.txnAccount();
    if (!account) return;

    const amount = parseFloat(amountInput?.replace(',', '.'));
    if (isNaN(amount) || amount < 0.01) {
      this.txnError.set(this.translate.instant('admin.accounts.errors.invalidAmount'));
      return;
    }

    this.txnSubmitting.set(true);
    this.txnError.set(null);
    this.accountService
      .withdraw({
        iban: account.iban,
        amount,
        description: description?.trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.txnSubmitting.set(false);
          this.showToast(this.translate.instant('admin.accounts.toast.withdrawalRegistered', { name: account.ownerFullName }));
          this.closeTxnModal();
          this.load();
        },
        error: (err) => {
          this.txnSubmitting.set(false);
          this.txnError.set(err?.error?.message ?? this.translate.instant('admin.accounts.errors.withdrawFailed'));
        },
      });
  }

  maskIban(iban: string): string {
    return iban.length <= 4 ? iban : `••••${iban.slice(-4)}`;
  }

  private showToast(message: string): void {
    clearTimeout(this.toastTimeout);
    this.toastMessage.set(message);
    this.toastTimeout = setTimeout(() => this.toastMessage.set(null), 3000);
  }
}
