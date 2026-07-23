import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AccountAdminService, BankAccountAdmin } from '../../../core/services/account-admin.service';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

const SAMPLE_SIZE = 200;

@Component({
  selector: 'app-admin-accounts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent],
  templateUrl: './admin-accounts.component.html',
  styleUrls: ['./admin-accounts.component.scss'],
})
export class AdminAccountsPage implements OnInit {
  private readonly accountService = inject(AccountAdminService);

  loading = signal(true);
  loadError = signal<string | null>(null);
  actionError = signal<string | null>(null);
  toastMessage = signal<string | null>(null);
  pendingIds = signal<Set<number>>(new Set());
  private toastTimeout?: ReturnType<typeof setTimeout>;

  accounts = signal<BankAccountAdmin[]>([]);
  totalElements = signal(0);
  sampledCount = signal(0);

  activeAccounts = computed(() => this.accounts().filter((a) => a.status === 'ACTIVE'));
  manageableAccounts = computed(() => this.accounts().filter((a) => a.status !== 'PENDING'));
  totalManagedAssets = computed(() => this.activeAccounts().reduce((sum, a) => sum + a.balance, 0));
  isSampleTruncated = computed(() => this.sampledCount() < this.totalElements());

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
        this.loadError.set('Unable to load accounts. Please try again later.');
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
          status === 'ACTIVE'
            ? `Account for ${account.ownerFullName} reactivated.`
            : `Account for ${account.ownerFullName} closed.`
        );
        this.load();
      },
      error: () => {
        this.actionError.set(`Unable to update the status of ${account.ownerFullName}'s account.`);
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

  private showToast(message: string): void {
    clearTimeout(this.toastTimeout);
    this.toastMessage.set(message);
    this.toastTimeout = setTimeout(() => this.toastMessage.set(null), 3000);
  }
}
