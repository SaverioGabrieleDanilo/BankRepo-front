import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  AccountAdminService,
  AccountStatus,
  BankAccountAdmin,
  AccountLimitsResponse,
} from '../../../core/services/account-admin.service';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { EMPLOYEE_NAV_TABS } from '../employee-nav';
import { initialsOf } from '../employee.utils';
import { EmployeeAccountMenu } from '../employee-account-menu/employee-account-menu.component';
import { EmployeeSidebarComponent } from '../employee-sidebar/employee-sidebar.component';

@Component({
  selector: 'app-employee-account-limits',
  standalone: true,
  imports: [FormsModule, RouterLink, RouterLinkActive, EmployeeAccountMenu, EmployeeSidebarComponent, CurrencyPipe, DatePipe],
  templateUrl: './employee-account-limits.component.html',
  styleUrls: ['./employee-account-limits.component.scss'],
})
export class EmployeeAccountLimitsPage implements OnInit {
  private accountAdminService = inject(AccountAdminService);
  private keycloakService = inject(KeycloakService);

  operatorInitials = computed(() => {
    const profile = this.keycloakService.userProfile();
    if (!profile) return '';
    return initialsOf(`${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || profile.username || '');
  });

  // Non esiste un endpoint di ricerca conti: si carica una pagina di conti
  // esistenti e l'operatore sceglie quello da configurare.
  accounts = signal<BankAccountAdmin[]>([]);
  selectedAccountId = signal<number | null>(null);
  isLoadingAccounts = signal<boolean>(true);
  isLoadingLimits = signal<boolean>(false);

  selectedAccount = computed(() =>
    this.accounts().find((a) => a.id === this.selectedAccountId()) ?? null
  );

  customerInitials = computed(() => initialsOf(this.selectedAccount()?.ownerFullName ?? ''));

  // Un conto CHIUSO/RIFIUTATO/IN_ATTESA non puo' operare: i limiti non hanno senso da modificare.
  isAccountEditable = computed(() => this.selectedAccount()?.status === 'ATTIVO');

  singleTransactionLimit = signal(0);
  dailyWithdrawalLimit = signal(0);
  monthlyTransferLimit = signal(0);

  // Valori cosi' come caricati dal server, non toccati dall'input: servono per il
  // confronto "Current Value" in UI e per "Reset Changes" senza dover ricontattare il backend.
  originalSingleTransactionLimit = signal(0);
  originalDailyWithdrawalLimit = signal(0);
  originalMonthlyTransferLimit = signal(0);

  // Utilizzo reale gia' calcolato dal backend (nessuna media/storico finto).
  dailyWithdrawalUsed = signal(0);
  monthlyTransferUsed = signal(0);
  limitsUpdatedAt = signal<string | null>(null);

  dailyUsagePercent = computed(() => this.usagePercent(this.dailyWithdrawalUsed(), this.dailyWithdrawalLimit()));
  monthlyUsagePercent = computed(() => this.usagePercent(this.monthlyTransferUsed(), this.monthlyTransferLimit()));

  hasUnsavedChanges = computed(() =>
    this.singleTransactionLimit() !== this.originalSingleTransactionLimit() ||
    this.dailyWithdrawalLimit() !== this.originalDailyWithdrawalLimit() ||
    this.monthlyTransferLimit() !== this.originalMonthlyTransferLimit()
  );

  isSaving = signal(false);
  isSaved = signal(false);
  isChangingStatus = signal(false);
  errorMessage = signal<string | null>(null);

  navTabs = EMPLOYEE_NAV_TABS;

  ngOnInit(): void {
    this.accountAdminService.getAccounts(0, 100).subscribe({
      next: (page) => {
        this.accounts.set(page.content);
        this.isLoadingAccounts.set(false);
        if (page.content.length > 0) {
          this.onSelectAccount(page.content[0].id);
        }
      },
      error: () => {
        this.isLoadingAccounts.set(false);
        this.errorMessage.set('Impossibile caricare l\'elenco conti. Riprova più tardi.');
      },
    });
  }

  onSelectAccount(accountId: number): void {
    this.selectedAccountId.set(accountId);
    this.isLoadingLimits.set(true);
    this.errorMessage.set(null);
    this.accountAdminService.getLimits(accountId).subscribe({
      next: (limits: AccountLimitsResponse) => {
        this.singleTransactionLimit.set(limits.singleTransactionLimit);
        this.dailyWithdrawalLimit.set(limits.dailyWithdrawalLimit);
        this.monthlyTransferLimit.set(limits.monthlyTransferLimit);
        this.originalSingleTransactionLimit.set(limits.singleTransactionLimit);
        this.originalDailyWithdrawalLimit.set(limits.dailyWithdrawalLimit);
        this.originalMonthlyTransferLimit.set(limits.monthlyTransferLimit);
        this.dailyWithdrawalUsed.set(limits.dailyWithdrawalUsed);
        this.monthlyTransferUsed.set(limits.monthlyTransferUsed);
        this.limitsUpdatedAt.set(limits.updatedAt);
        this.isLoadingLimits.set(false);
      },
      error: () => {
        this.errorMessage.set('Impossibile caricare i massimali per questo conto.');
        this.isLoadingLimits.set(false);
      },
    });
  }

  resetChanges(): void {
    this.singleTransactionLimit.set(this.originalSingleTransactionLimit());
    this.dailyWithdrawalLimit.set(this.originalDailyWithdrawalLimit());
    this.monthlyTransferLimit.set(this.originalMonthlyTransferLimit());
  }

  changeAccountStatus(status: AccountStatus): void {
    const accountId = this.selectedAccountId();
    if (accountId === null) return;

    this.isChangingStatus.set(true);
    this.errorMessage.set(null);

    this.accountAdminService.changeStatus(accountId, status).subscribe({
      next: (updated) => {
        this.accounts.update((list) => list.map((a) => (a.id === accountId ? updated : a)));
        this.isChangingStatus.set(false);
      },
      error: (err) => {
        this.isChangingStatus.set(false);
        this.errorMessage.set(err?.error?.message ?? 'Impossibile aggiornare lo stato del conto. Riprova.');
      },
    });
  }

  private usagePercent(used: number, limit: number): number {
    if (limit <= 0) return 0;
    return Math.min(100, Math.round((used / limit) * 100));
  }

  onSingleLimitInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.singleTransactionLimit.set(Number(input.value) || 0);
  }

  onDailyLimitInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.dailyWithdrawalLimit.set(Number(input.value) || 0);
  }

  onMonthlyLimitInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.monthlyTransferLimit.set(Number(input.value) || 0);
  }

  saveChanges(): void {
    const accountId = this.selectedAccountId();
    if (accountId === null) return;

    this.isSaving.set(true);
    this.errorMessage.set(null);

    this.accountAdminService
      .updateLimits(accountId, {
        singleTransactionLimit: this.singleTransactionLimit(),
        dailyWithdrawalLimit: this.dailyWithdrawalLimit(),
        monthlyTransferLimit: this.monthlyTransferLimit(),
      })
      .subscribe({
        next: () => {
          this.originalSingleTransactionLimit.set(this.singleTransactionLimit());
          this.originalDailyWithdrawalLimit.set(this.dailyWithdrawalLimit());
          this.originalMonthlyTransferLimit.set(this.monthlyTransferLimit());
          this.isSaving.set(false);
          this.isSaved.set(true);
          setTimeout(() => this.isSaved.set(false), 2000);
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.message ?? 'Impossibile salvare i massimali. Riprova.');
        },
      });
  }
}
