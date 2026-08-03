import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { forkJoin, interval } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { UserService } from '../../../core/user/services/user.service';
import { AccountAdminService } from '../../../core/bank-account/services/bank-account-admin.service';
import { BankAccountAdmin } from '../../../core/bank-account/models/bank-account-admin.model';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { AdminTransaction } from '../../../core/transaction/models/transaction.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

const ACCOUNT_SAMPLE_SIZE = 100;
const TXN_SAMPLE_SIZE = 100;
const BUCKET_COUNT = 6;
const BUCKET_SPAN_MS = 4 * 60 * 60 * 1000; // 4h per bucket, covers the last 24h
const REFRESH_INTERVAL_MS = 15000; // keep pending requests/deposits current without a manual reload

@Component({
  selector: 'app-admin-kpis',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent, TranslatePipe],
  templateUrl: './admin-kpis.component.html',
  styleUrls: ['./admin-kpis.component.scss'],
})
export class AdminKpisPage implements OnInit {
  private readonly userService = inject(UserService);
  private readonly accountService = inject(AccountAdminService);
  private readonly transactionService = inject(TransactionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly translate = inject(TranslateService);

  loading = signal(true);
  loadError = signal<string | null>(null);

  activeUsers = signal(0);
  pendingApprovals = signal(0);
  totalManagedAssets = signal(0);

  nodeCpuLoad = 24.5;
  nodeLatencyMs = 12;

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

    // Refresh in the background so newly opened requests and deposits (e.g. a
    // customer's first deposit) appear without requiring a manual reload.
    interval(REFRESH_INTERVAL_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh());
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.refresh(() => this.loading.set(false));
  }

  private refresh(onComplete?: () => void): void {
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
        onComplete?.();
      },
      error: () => {
        this.loadError.set(this.translate.instant('admin.kpis.errors.loadMetricsFailed'));
        onComplete?.();
      },
    });
  }

  maskIban(iban: string): string {
    return iban.length <= 4 ? iban : `••••${iban.slice(-4)}`;
  }

  relativeTime(iso: string): string {
    const diffMs = Date.now() - new Date(iso).getTime();
    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 1) return this.translate.instant('admin.kpis.relativeTime.justNow');
    if (minutes < 60) return this.translate.instant('admin.kpis.relativeTime.minAgo', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
      return this.translate.instant(
        hours === 1 ? 'admin.kpis.relativeTime.hourAgo' : 'admin.kpis.relativeTime.hoursAgo',
        { count: hours }
      );
    }
    const days = Math.floor(hours / 24);
    return this.translate.instant(
      days === 1 ? 'admin.kpis.relativeTime.dayAgo' : 'admin.kpis.relativeTime.daysAgo',
      { count: days }
    );
  }

  typeLabel(type: AdminTransaction['type']): string {
    return {
      DEPOSIT: 'admin.shared.txnType.deposit',
      WITHDRAWAL: 'admin.shared.txnType.withdrawal',
      BANK_TRANSFER: 'admin.shared.txnType.transfer',
      INTERNAL_TRANSFER: 'admin.shared.txnType.internalTransfer',
    }[type];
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
