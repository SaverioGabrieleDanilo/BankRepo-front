import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AccountService } from '../shared/account.service';
import { AdminAccount } from '../shared/account.model';
import { AdminShellComponent } from '../shared/admin-shell.component';
import { AdminTopbarComponent } from '../shared/admin-topbar.component';

const SAMPLE_SIZE = 200;

@Component({
  selector: 'app-admin-approvals',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AdminShellComponent, AdminTopbarComponent],
  templateUrl: './admin-approvals.component.html',
  styleUrl: './admin-approvals.component.scss',
})
export class AdminApprovalsPage implements OnInit {
  private readonly accountService = inject(AccountService);

  loading = signal(true);
  loadError = signal<string | null>(null);
  actionError = signal<string | null>(null);
  toastMessage = signal<string | null>(null);
  pendingIds = signal<Set<number>>(new Set());
  private toastTimeout?: ReturnType<typeof setTimeout>;

  accounts = signal<AdminAccount[]>([]);
  totalElements = signal(0);
  sampledCount = signal(0);

  pendingAccounts = computed(() => this.accounts().filter((a) => a.status === 'IN_ATTESA'));
  totalDeposits = computed(() => this.pendingAccounts().reduce((sum, a) => sum + a.balance, 0));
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
        this.loadError.set('Impossibile caricare le richieste di apertura conto. Riprova più tardi.');
        this.loading.set(false);
      },
    });
  }

  decide(account: AdminAccount, approved: boolean): void {
    this.actionError.set(null);
    this.pendingIds.update((ids) => new Set(ids).add(account.id));

    this.accountService.approveAccount(account.id, approved).subscribe({
      next: () => {
        this.accounts.update((list) => list.filter((a) => a.id !== account.id));
        this.pendingIds.update((ids) => {
          const next = new Set(ids);
          next.delete(account.id);
          return next;
        });
        this.showToast(
          approved
            ? `Conto di ${account.ownerFullName} approvato.`
            : `Conto di ${account.ownerFullName} rifiutato.`
        );
      },
      error: () => {
        this.actionError.set(`Impossibile aggiornare la richiesta di ${account.ownerFullName}.`);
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
