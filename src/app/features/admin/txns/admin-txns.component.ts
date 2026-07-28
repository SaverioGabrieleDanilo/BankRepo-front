import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { AdminTransaction, TransactionType } from '../../../core/transaction/models/transaction.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

type TypeFilter = 'ALL' | TransactionType;

// The backend doesn't expose filters/sorting for monitoring: a large sample
// is loaded once and filtered/paginated client-side (same pattern as admin-accounts).
const SAMPLE_SIZE = 100;
const ROWS_PER_PAGE = 10;

const CSV_HEADER = ['ID', 'Date', 'Type', 'Amount', 'Sender', 'Sender IBAN', 'Recipient', 'Recipient IBAN', 'Reason'];

@Component({
  selector: 'app-admin-txns',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent],
  templateUrl: './admin-txns.component.html',
  styleUrls: ['./admin-txns.component.scss'],
})
export class AdminTxnsPage implements OnInit {
  private readonly transactionService = inject(TransactionService);

  transactions = signal<AdminTransaction[]>([]);
  totalElements = signal(0);
  loading = signal(true);
  loadError = signal<string | null>(null);

  typeFilter = signal<TypeFilter>('ALL');
  amountMin = signal<number | null>(null);
  amountMax = signal<number | null>(null);
  searchTerm = signal('');

  currentPage = signal(0);
  selectedTransaction = signal<AdminTransaction | null>(null);

  approvingIds = signal<Set<number>>(new Set());
  approveError = signal<string | null>(null);

  pendingDeposits = computed(() =>
    this.transactions().filter((tx) => tx.status === 'PENDING' && tx.type === 'DEPOSIT')
  );

  readonly filters: { label: string; value: TypeFilter }[] = [
    { label: 'All', value: 'ALL' },
    { label: 'Deposits', value: 'DEPOSIT' },
    { label: 'Withdrawals', value: 'WITHDRAWAL' },
    { label: 'Transfers', value: 'BANK_TRANSFER' },
    { label: 'Internal Transfers', value: 'INTERNAL_TRANSFER' },
  ];

  filteredTransactions = computed(() => {
    const filter = this.typeFilter();
    const min = this.amountMin();
    const max = this.amountMax();
    const term = this.searchTerm().trim().toLowerCase();

    return this.transactions().filter((tx) => {
      const matchesType = filter === 'ALL' || tx.type === filter;
      const matchesMin = min === null || tx.amount >= min;
      const matchesMax = max === null || tx.amount <= max;
      const matchesTerm =
        !term ||
        tx.payerFullName.toLowerCase().includes(term) ||
        tx.payeeFullName.toLowerCase().includes(term) ||
        tx.payerIban.toLowerCase().includes(term) ||
        tx.payeeIban.toLowerCase().includes(term) ||
        String(tx.id).includes(term);
      return matchesType && matchesMin && matchesMax && matchesTerm;
    });
  });

  pagedTransactions = computed(() => {
    const start = this.currentPage() * ROWS_PER_PAGE;
    return this.filteredTransactions().slice(start, start + ROWS_PER_PAGE);
  });

  totalFilteredPages = computed(() => Math.max(1, Math.ceil(this.filteredTransactions().length / ROWS_PER_PAGE)));

  showingRange = computed(() => {
    const shown = this.pagedTransactions().length;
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

  volumeLast24h = computed(() => {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return this.transactions()
      .filter((tx) => new Date(tx.transactionDate).getTime() >= dayAgo)
      .reduce((sum, tx) => sum + tx.amount, 0);
  });

  volumeLast1h = computed(() => {
    const hourAgo = Date.now() - 60 * 60 * 1000;
    return this.transactions()
      .filter((tx) => new Date(tx.transactionDate).getTime() >= hourAgo)
      .reduce((sum, tx) => sum + tx.amount, 0);
  });

  sampledCount = computed(() => this.transactions().length);
  isSampleTruncated = computed(() => this.sampledCount() < this.totalElements());

  ngOnInit(): void {
    this.load();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeDetail();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.transactionService.getTransactions(0, SAMPLE_SIZE).subscribe({
      next: (page) => {
        this.transactions.set(page.content);
        this.totalElements.set(page.totalElements);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Unable to load transactions. Please try again later.');
        this.loading.set(false);
      },
    });
  }

  setFilter(filter: TypeFilter): void {
    this.typeFilter.set(filter);
    this.currentPage.set(0);
  }

  onAmountMinInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.amountMin.set(value === '' ? null : Number(value));
    this.currentPage.set(0);
  }

  onAmountMaxInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.amountMax.set(value === '' ? null : Number(value));
    this.currentPage.set(0);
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

  openDetail(tx: AdminTransaction): void {
    this.selectedTransaction.set(tx);
  }

  closeDetail(): void {
    this.selectedTransaction.set(null);
  }

  typeLabel(type: TransactionType): string {
    return { DEPOSIT: 'Deposit', WITHDRAWAL: 'Withdrawal', BANK_TRANSFER: 'Transfer', INTERNAL_TRANSFER: 'Internal Transfer' }[type];
  }

  typeIcon(type: TransactionType): string {
    return {
      DEPOSIT: 'add_circle',
      WITHDRAWAL: 'remove_circle',
      BANK_TRANSFER: 'send',
      INTERNAL_TRANSFER: 'swap_horiz',
    }[type];
  }

  isSameAccount(tx: AdminTransaction): boolean {
    return tx.payerIban === tx.payeeIban;
  }

  isApproving(id: number): boolean {
    return this.approvingIds().has(id);
  }

  approveDeposit(id: number, approved: boolean): void {
    this.approvingIds.update((ids) => new Set(ids).add(id));
    this.approveError.set(null);
    this.transactionService.approveTransaction(id, approved).subscribe({
      next: () => {
        this.stopApproving(id);
        this.load();
      },
      error: () => {
        this.stopApproving(id);
        this.approveError.set(
          approved ? 'Unable to approve the deposit. Please try again.' : 'Unable to reject the deposit. Please try again.'
        );
      },
    });
  }

  private stopApproving(id: number): void {
    this.approvingIds.update((ids) => {
      const next = new Set(ids);
      next.delete(id);
      return next;
    });
  }

  statusLabel(status: AdminTransaction['status']): string {
    return { EXECUTED: 'Completed', PENDING: 'Pending', REJECTED: 'Rejected' }[status];
  }

  statusIcon(status: AdminTransaction['status']): string {
    return { EXECUTED: 'check_circle', PENDING: 'hourglass_top', REJECTED: 'cancel' }[status];
  }

  statusPillClass(status: AdminTransaction['status']): string {
    return `status-pill status-pill--${status.toLowerCase()}`;
  }

  maskIban(iban: string): string {
    return iban.length <= 4 ? iban : `••••${iban.slice(-4)}`;
  }

  exportCsv(): void {
    const rows = this.filteredTransactions();
    if (rows.length === 0) return;

    const lines = rows.map((tx) => [
      String(tx.id),
      tx.transactionDate,
      this.typeLabel(tx.type),
      String(tx.amount),
      tx.payerFullName,
      tx.payerIban,
      this.isSameAccount(tx) ? '' : tx.payeeFullName,
      this.isSameAccount(tx) ? '' : tx.payeeIban,
      tx.description ?? '',
    ]);

    const csv = [CSV_HEADER, ...lines].map((row) => row.map((value) => this.csvEscape(value)).join(',')).join('\r\n');

    // Leading BOM: makes Excel open the CSV correctly with accented characters (UTF-8).
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private csvEscape(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }
}
