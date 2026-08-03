import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AccountAdminService } from '../../../core/bank-account/services/bank-account-admin.service';
import { BankAccountAdmin, DepositType } from '../../../core/bank-account/models/bank-account-admin.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { maskIban, createPaginationState } from '../../../shared/utils';
import { AdminTxnModalComponent } from './admin-txn-modal/admin-txn-modal.component';

const SAMPLE_SIZE = 200;
const ROWS_PER_PAGE = 10;

@Component({
  selector: 'app-admin-accounts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent, TranslatePipe, AdminTxnModalComponent],
  templateUrl: './admin-accounts.component.html',
  styleUrls: ['./admin-accounts.component.scss'],
})
export class AdminAccountsPage implements OnInit {
  private readonly accountService = inject(AccountAdminService);
  private readonly translate = inject(TranslateService);

  maskIban = maskIban;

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

  private pagination = createPaginationState(() => this.filteredAccounts(), ROWS_PER_PAGE);
  currentPage = this.pagination.currentPage;
  pagedAccounts = this.pagination.pagedItems;
  totalFilteredPages = this.pagination.totalFilteredPages;
  showingRange = this.pagination.showingRange;
  visiblePages = this.pagination.visiblePages;
  goToPage = this.pagination.goToPage;
  prevPage = this.pagination.prevPage;
  nextPage = this.pagination.nextPage;

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
    this.pagination.resetPage();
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

  onDepositConfirmed(event: { amount: number; depositType: DepositType; itemsCount: number; description?: string }): void {
    const account = this.txnAccount();
    if (!account) return;

    this.txnSubmitting.set(true);
    this.txnError.set(null);
    this.accountService
      .deposit({
        iban: account.iban,
        ...event,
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

  onWithdrawConfirmed(event: { amount: number; description?: string }): void {
    const account = this.txnAccount();
    if (!account) return;

    this.txnSubmitting.set(true);
    this.txnError.set(null);
    this.accountService
      .withdraw({
        iban: account.iban,
        ...event,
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

  private showToast(message: string): void {
    clearTimeout(this.toastTimeout);
    this.toastMessage.set(message);
    this.toastTimeout = setTimeout(() => this.toastMessage.set(null), 3000);
  }
}
