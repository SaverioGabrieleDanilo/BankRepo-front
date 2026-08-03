import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { AdminTransaction, TransactionType } from '../../../core/transaction/models/transaction.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';
import { maskIban, downloadCsv, createPaginationState } from '../../../shared/utils';

type TypeFilter = 'ALL' | TransactionType;

const SAMPLE_SIZE = 100;
const ROWS_PER_PAGE = 10;

const CSV_HEADER = ['ID', 'Date', 'Type', 'Amount', 'Sender', 'Sender IBAN', 'Recipient', 'Recipient IBAN', 'Reason'];

@Component({
  selector: 'app-admin-txns',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent, TranslatePipe],
  templateUrl: './admin-txns.component.html',
  styleUrls: ['./admin-txns.component.scss'],
})
export class AdminTxnsPage implements OnInit {
  private readonly transactionService = inject(TransactionService);
  private readonly translate = inject(TranslateService);

  maskIban = maskIban;

  transactions = signal<AdminTransaction[]>([]);
  totalElements = signal(0);
  loading = signal(true);
  loadError = signal<string | null>(null);

  typeFilter = signal<TypeFilter>('ALL');
  amountMin = signal<number | null>(null);
  amountMax = signal<number | null>(null);
  searchTerm = signal('');

  selectedTransaction = signal<AdminTransaction | null>(null);

  approvingIds = signal<Set<number>>(new Set());
  approveError = signal<string | null>(null);

  pendingDeposits = computed(() =>
    this.transactions().filter((tx) => tx.status === 'PENDING' && tx.type === 'DEPOSIT')
  );

  readonly filters: { label: string; value: TypeFilter }[] = [
    { label: 'admin.txns.filters.all', value: 'ALL' },
    { label: 'admin.txns.filters.deposits', value: 'DEPOSIT' },
    { label: 'admin.txns.filters.withdrawals', value: 'WITHDRAWAL' },
    { label: 'admin.txns.filters.transfers', value: 'BANK_TRANSFER' },
    { label: 'admin.txns.filters.internalTransfers', value: 'INTERNAL_TRANSFER' },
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

  private pagination = createPaginationState(() => this.filteredTransactions(), ROWS_PER_PAGE);
  currentPage = this.pagination.currentPage;
  pagedTransactions = this.pagination.pagedItems;
  totalFilteredPages = this.pagination.totalFilteredPages;
  showingRange = this.pagination.showingRange;
  visiblePages = this.pagination.visiblePages;
  goToPage = this.pagination.goToPage;
  prevPage = this.pagination.prevPage;
  nextPage = this.pagination.nextPage;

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
        this.loadError.set(this.translate.instant('admin.txns.errors.loadFailed'));
        this.loading.set(false);
      },
    });
  }

  setFilter(filter: TypeFilter): void {
    this.typeFilter.set(filter);
    this.pagination.resetPage();
  }

  onAmountMinInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.amountMin.set(value === '' ? null : Number(value));
    this.pagination.resetPage();
  }

  onAmountMaxInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.amountMax.set(value === '' ? null : Number(value));
    this.pagination.resetPage();
  }

  onSearchInput(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
    this.pagination.resetPage();
  }

  openDetail(tx: AdminTransaction): void {
    this.selectedTransaction.set(tx);
  }

  closeDetail(): void {
    this.selectedTransaction.set(null);
  }

  typeLabel(type: TransactionType): string {
    return {
      DEPOSIT: 'admin.shared.txnType.deposit',
      WITHDRAWAL: 'admin.shared.txnType.withdrawal',
      BANK_TRANSFER: 'admin.shared.txnType.transfer',
      INTERNAL_TRANSFER: 'admin.shared.txnType.internalTransfer',
    }[type];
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
          this.translate.instant(
            approved ? 'admin.txns.errors.approveDepositFailed' : 'admin.txns.errors.rejectDepositFailed'
          )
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
    return {
      EXECUTED: 'admin.shared.txnStatus.completed',
      PENDING: 'admin.shared.txnStatus.pending',
      REJECTED: 'admin.shared.txnStatus.rejected',
    }[status];
  }

  statusIcon(status: AdminTransaction['status']): string {
    return { EXECUTED: 'check_circle', PENDING: 'hourglass_top', REJECTED: 'cancel' }[status];
  }

  statusPillClass(status: AdminTransaction['status']): string {
    return `status-pill status-pill--${status.toLowerCase()}`;
  }

  exportCsv(): void {
    const rows = this.filteredTransactions().map((tx) => [
      String(tx.id),
      tx.transactionDate,
      this.translate.instant(this.typeLabel(tx.type)),
      String(tx.amount),
      tx.payerFullName,
      tx.payerIban,
      this.isSameAccount(tx) ? '' : tx.payeeFullName,
      this.isSameAccount(tx) ? '' : tx.payeeIban,
      tx.description ?? '',
    ]);
    downloadCsv(CSV_HEADER, rows, `transactions_${new Date().toISOString().slice(0, 10)}.csv`);
  }
}
