import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { AccountAdminService } from '../../../core/bank-account/services/bank-account-admin.service';
import { BankAccountAdmin } from '../../../core/bank-account/models/bank-account-admin.model';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { AdminTransaction } from '../../../core/transaction/models/transaction.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

type BatchAction = '' | 'approve' | 'reject';

const SAMPLE_SIZE = 200;
const TXN_SAMPLE_SIZE = 200;
const ROWS_PER_PAGE = 10;
const CSV_HEADER = ['ID', 'Requester', 'Username', 'IBAN', 'Balance', 'Request Date'];

interface RecentAction {
  name: string;
  approved: boolean;
}

@Component({
  selector: 'app-admin-approvals',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent],
  templateUrl: './admin-approvals.component.html',
  styleUrls: ['./admin-approvals.component.scss'],
})
export class AdminApprovalsPage implements OnInit {
  private readonly accountService = inject(AccountAdminService);
  private readonly transactionService = inject(TransactionService);

  loading = signal(true);
  loadError = signal<string | null>(null);
  actionError = signal<string | null>(null);
  toastMessage = signal<string | null>(null);
  pendingIds = signal<Set<number>>(new Set());
  private toastTimeout?: ReturnType<typeof setTimeout>;

  accounts = signal<BankAccountAdmin[]>([]);
  totalElements = signal(0);
  sampledCount = signal(0);
  transactionsSample = signal<AdminTransaction[]>([]);
  private transactionsTotalElements = signal(0);

  searchTerm = signal('');
  selectedIds = signal<Set<number>>(new Set());
  batchAction = signal<BatchAction>('');
  currentPage = signal(0);
  recentActions = signal<RecentAction[]>([]);

  pendingAccounts = computed(() => this.accounts().filter((a) => a.status === 'PENDING'));

  filteredAccounts = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const pending = this.pendingAccounts();
    if (!term) return pending;
    return pending.filter(
      (a) =>
        a.ownerFullName.toLowerCase().includes(term) ||
        a.ownerUsername.toLowerCase().includes(term) ||
        a.iban.toLowerCase().includes(term)
    );
  });

  pagedAccounts = computed(() => {
    const start = this.currentPage() * ROWS_PER_PAGE;
    return this.filteredAccounts().slice(start, start + ROWS_PER_PAGE);
  });

  totalFilteredPages = computed(() => Math.max(1, Math.ceil(this.filteredAccounts().length / ROWS_PER_PAGE)));

  visiblePages = computed(() => {
    const total = this.totalFilteredPages();
    const current = this.currentPage();
    const windowSize = Math.min(5, total);
    let start = Math.max(0, current - Math.floor(windowSize / 2));
    const end = Math.min(total, start + windowSize);
    start = Math.max(0, end - windowSize);
    return Array.from({ length: end - start }, (_, i) => start + i);
  });

  showingRange = computed(() => {
    const shown = this.pagedAccounts().length;
    if (shown === 0) return { start: 0, end: 0 };
    const start = this.currentPage() * ROWS_PER_PAGE + 1;
    return { start, end: start + shown - 1 };
  });

  totalDeposits = computed(() =>
    this.transactionsSample()
      .filter((tx) => tx.type === 'DEPOSIT' && tx.status === 'EXECUTED')
      .reduce((sum, tx) => sum + tx.amount, 0)
  );
  isTxnSampleTruncated = computed(() => this.transactionsSample().length < this.transactionsTotalElements());
  isSampleTruncated = computed(() => this.sampledCount() < this.totalElements());

  allOnPageSelected = computed(() => {
    const page = this.pagedAccounts();
    return page.length > 0 && page.every((a) => this.selectedIds().has(a.id));
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      accountsPage: this.accountService.getAccounts(0, SAMPLE_SIZE),
      transactionsPage: this.transactionService.getTransactions(0, TXN_SAMPLE_SIZE),
    }).subscribe({
      next: ({ accountsPage, transactionsPage }) => {
        this.accounts.set(accountsPage.content);
        this.totalElements.set(accountsPage.totalElements);
        this.sampledCount.set(accountsPage.content.length);
        this.transactionsSample.set(transactionsPage.content);
        this.transactionsTotalElements.set(transactionsPage.totalElements);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Unable to load account opening requests. Please try again later.');
        this.loading.set(false);
      },
    });
  }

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

  toggleSelect(id: number): void {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  toggleSelectAllOnPage(): void {
    const page = this.pagedAccounts();
    const allSelected = this.allOnPageSelected();
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      for (const account of page) {
        if (allSelected) next.delete(account.id);
        else next.add(account.id);
      }
      return next;
    });
  }

  isSelected(id: number): boolean {
    return this.selectedIds().has(id);
  }

  onBatchActionChange(event: Event): void {
    this.batchAction.set((event.target as HTMLSelectElement).value as BatchAction);
  }

  applyBatchAction(): void {
    const action = this.batchAction();
    if (!action) return;

    const ids = this.selectedIds();
    const targets = this.accounts().filter((a) => ids.has(a.id));
    this.batchAction.set('');
    this.selectedIds.set(new Set());

    for (const account of targets) {
      this.decide(account, action === 'approve');
    }
  }

  decide(account: BankAccountAdmin, approved: boolean): void {
    this.actionError.set(null);
    this.pendingIds.update((ids) => new Set(ids).add(account.id));

    this.accountService.approve(account.id, approved).subscribe({
      next: () => {
        this.pendingIds.update((ids) => {
          const next = new Set(ids);
          next.delete(account.id);
          return next;
        });
        this.recentActions.update((list) => [{ name: account.ownerFullName, approved }, ...list].slice(0, 5));
        this.showToast(
          approved ? `Account for ${account.ownerFullName} approved.` : `Account for ${account.ownerFullName} rejected.`
        );
        this.load();
      },
      error: () => {
        this.actionError.set(`Unable to update the request of ${account.ownerFullName}.`);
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

  maskIban(iban: string): string {
    return iban.length <= 4 ? iban : `••••${iban.slice(-4)}`;
  }

  initials(fullName: string): string {
    return fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  exportCsv(): void {
    const rows = this.filteredAccounts();
    if (rows.length === 0) return;

    const lines = rows.map((a) => [
      String(a.id),
      a.ownerFullName,
      a.ownerUsername,
      a.iban,
      String(a.balance),
      a.openingDate,
    ]);

    const csv = [CSV_HEADER, ...lines].map((row) => row.map((value) => this.csvEscape(value)).join(',')).join('\r\n');

    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `account_opening_requests_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private csvEscape(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  private showToast(message: string): void {
    clearTimeout(this.toastTimeout);
    this.toastMessage.set(message);
    this.toastTimeout = setTimeout(() => this.toastMessage.set(null), 3000);
  }
}
