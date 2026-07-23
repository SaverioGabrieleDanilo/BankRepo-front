import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { UserService } from '../../../core/services/user.service';
import { AccountAdminService, BankAccountAdmin } from '../../../core/services/account-admin.service';
import { TransactionService } from '../txns/transaction.service';
import { AdminTransaction } from '../txns/transaction.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

const ACCOUNT_SAMPLE_SIZE = 100;
const TXN_SAMPLE_SIZE = 100;
const BUCKET_COUNT = 6;
const BUCKET_SPAN_MS = 4 * 60 * 60 * 1000; // 4h per bucket, copre le ultime 24h

@Component({
  selector: 'app-admin-kpis',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent],
  templateUrl: './admin-kpis.component.html',
  styleUrl: './admin-kpis.component.scss',
})
export class AdminKpisPage implements OnInit {
  private readonly userService = inject(UserService);
  private readonly accountService = inject(AccountAdminService);
  private readonly transactionService = inject(TransactionService);

  loading = signal(true);
  loadError = signal<string | null>(null);

  activeUsers = signal(0);
  pendingApprovals = signal(0);
  totalManagedAssets = signal(0);

  private accountsSample = signal<BankAccountAdmin[]>([]);
  private accountsTotalElements = signal(0);
  private transactionsSample = signal<AdminTransaction[]>([]);

  pendingAccountsSample = computed(() => this.accountsSample().filter((a) => a.status === 'PENDING'));

  topPendingRequests = computed(() =>
    [...this.pendingAccountsSample()]
      .sort((a, b) => new Date(a.openingDate).getTime() - new Date(b.openingDate).getTime())
      .slice(0, 4)
  );

  avgWaitMinutes = computed(() => {
    const pending = this.pendingAccountsSample();
    if (pending.length === 0) return null;
    const now = Date.now();
    const totalMs = pending.reduce((sum, a) => sum + (now - new Date(a.openingDate).getTime()), 0);
    return Math.round(totalMs / pending.length / 60000);
  });

  recentTransactions = computed(() =>
    [...this.transactionsSample()]
      .sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime())
      .slice(0, 5)
  );

  volumeLast24h = computed(() => {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return this.transactionsSample()
      .filter((tx) => new Date(tx.transactionDate).getTime() >= dayAgo)
      .reduce((sum, tx) => sum + tx.amount, 0);
  });

  volumeBuckets = computed(() => {
    const now = Date.now();
    const buckets = Array.from({ length: BUCKET_COUNT }, () => 0);

    for (const tx of this.transactionsSample()) {
      const age = now - new Date(tx.transactionDate).getTime();
      const bucketIndex = BUCKET_COUNT - 1 - Math.floor(age / BUCKET_SPAN_MS);
      if (bucketIndex >= 0 && bucketIndex < BUCKET_COUNT) {
        buckets[bucketIndex] += tx.amount;
      }
    }

    const max = Math.max(...buckets, 1);
    return buckets.map((value) => Math.max(4, Math.round((value / max) * 100)));
  });

  isAccountSampleTruncated = computed(() => this.accountsSample().length < this.accountsTotalElements());

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      userStats: this.userService.getStats(),
      accountStats: this.accountService.getStats(),
      accountsPage: this.accountService.getAccounts(0, ACCOUNT_SAMPLE_SIZE),
      transactionsPage: this.transactionService.getTransactions(0, TXN_SAMPLE_SIZE),
    }).subscribe({
      next: ({ userStats, accountStats, accountsPage, transactionsPage }) => {
        this.activeUsers.set(userStats.activeUsers);
        this.pendingApprovals.set(accountStats.pendingApprovals);
        this.totalManagedAssets.set(accountStats.totalManagedAssets);
        this.accountsSample.set(accountsPage.content);
        this.accountsTotalElements.set(accountsPage.totalElements);
        this.transactionsSample.set(transactionsPage.content);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Impossibile caricare le metriche. Riprova più tardi.');
        this.loading.set(false);
      },
    });
  }

  maskIban(iban: string): string {
    return iban.length <= 4 ? iban : `••••${iban.slice(-4)}`;
  }

  relativeTime(iso: string): string {
    const diffMs = Date.now() - new Date(iso).getTime();
    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 1) return 'adesso';
    if (minutes < 60) return `${minutes} min fa`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ${hours === 1 ? 'ora' : 'ore'} fa`;
    const days = Math.floor(hours / 24);
    return `${days} ${days === 1 ? 'giorno' : 'giorni'} fa`;
  }

  typeLabel(type: AdminTransaction['type']): string {
    return { DEPOSIT: 'Versamento', WITHDRAWAL: 'Prelievo', BANK_TRANSFER: 'Bonifico', INTERNAL_TRANSFER: 'Giroconto' }[type];
  }

  typeIcon(type: AdminTransaction['type']): string {
    return {
      DEPOSIT: 'add_circle',
      WITHDRAWAL: 'remove_circle',
      BANK_TRANSFER: 'send',
      INTERNAL_TRANSFER: 'swap_horiz',
    }[type];
  }
}
