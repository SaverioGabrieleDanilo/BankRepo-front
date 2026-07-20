import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TransactionService } from './transaction.service';
import { AdminTransaction, TransactionType } from './transaction.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

type TypeFilter = 'ALL' | TransactionType;

const PAGE_SIZE = 30;

@Component({
  selector: 'app-admin-txns',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent],
  templateUrl: './admin-txns.component.html',
  styleUrl: './admin-txns.component.scss',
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

  readonly filters: { label: string; value: TypeFilter }[] = [
    { label: 'Tutte', value: 'ALL' },
    { label: 'Versamenti', value: 'VERSAMENTO' },
    { label: 'Prelievi', value: 'PRELIEVO' },
    { label: 'Bonifici', value: 'BONIFICO' },
    { label: 'Giroconti', value: 'GIROCONTO' },
  ];

  filteredTransactions = computed(() => {
    const filter = this.typeFilter();
    const min = this.amountMin();
    const max = this.amountMax();

    return this.transactions().filter((tx) => {
      const matchesType = filter === 'ALL' || tx.type === filter;
      const matchesMin = min === null || tx.amount >= min;
      const matchesMax = max === null || tx.amount <= max;
      return matchesType && matchesMin && matchesMax;
    });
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

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.transactionService.getTransactions(0, PAGE_SIZE).subscribe({
      next: (page) => {
        this.transactions.set(page.content);
        this.totalElements.set(page.totalElements);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossibile caricare le transazioni. Riprova più tardi.');
        this.loading.set(false);
      },
    });
  }

  setFilter(filter: TypeFilter): void {
    this.typeFilter.set(filter);
  }

  onAmountMinInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.amountMin.set(value === '' ? null : Number(value));
  }

  onAmountMaxInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.amountMax.set(value === '' ? null : Number(value));
  }

  typeLabel(type: TransactionType): string {
    return { VERSAMENTO: 'Versamento', PRELIEVO: 'Prelievo', BONIFICO: 'Bonifico', GIROCONTO: 'Giroconto' }[type];
  }

  typeIcon(type: TransactionType): string {
    return {
      VERSAMENTO: 'add_circle',
      PRELIEVO: 'remove_circle',
      BONIFICO: 'send',
      GIROCONTO: 'swap_horiz',
    }[type];
  }

  isSameAccount(tx: AdminTransaction): boolean {
    return tx.payerIban === tx.payeeIban;
  }

  maskIban(iban: string): string {
    return iban.length <= 4 ? iban : `••••${iban.slice(-4)}`;
  }
}
