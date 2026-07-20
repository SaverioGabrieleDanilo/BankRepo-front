import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  AccountAdminService,
  BankAccountAdmin,
  AccountLimitsResponse,
} from '../../../core/services/account-admin.service';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { EMPLOYEE_NAV_TABS } from '../employee-nav';
import { initialsOf } from '../employee.utils';
import { EmployeeAccountMenu } from '../employee-account-menu/employee-account-menu.component';

@Component({
  selector: 'app-employee-account-limits',
  standalone: true,
  imports: [FormsModule, RouterLink, RouterLinkActive, EmployeeAccountMenu],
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

  singleTransactionLimit = signal(0);
  dailyWithdrawalLimit = signal(0);
  monthlyTransferLimit = signal(0);

  isSaving = signal(false);
  isSaved = signal(false);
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
        this.isLoadingLimits.set(false);
      },
      error: () => {
        this.errorMessage.set('Impossibile caricare i massimali per questo conto.');
        this.isLoadingLimits.set(false);
      },
    });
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
