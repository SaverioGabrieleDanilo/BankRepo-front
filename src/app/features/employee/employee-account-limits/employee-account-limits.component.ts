import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import {
  AccountAdminService,
} from '../../../core/bank-account/services/bank-account-admin.service';
import {
  AccountStatus,
  BankAccountAdmin,
  AccountLimitsResponse,
} from '../../../core/bank-account/models/bank-account-admin.model';
import { initialsOf, usagePercent } from '../../../shared/utils';
import { EmployeeSidebarComponent } from '../employee-sidebar/employee-sidebar.component';
import { EmployeeTopbarComponent } from '../employee-topbar/employee-topbar.component';
import { EmployeeBottomNavComponent } from '../employee-bottom-nav/employee-bottom-nav.component';

@Component({
  selector: 'app-employee-account-limits',
  standalone: true,
  imports: [
    FormsModule,
    EmployeeSidebarComponent,
    EmployeeTopbarComponent,
    EmployeeBottomNavComponent,
    CurrencyPipe,
    DatePipe,
    TranslatePipe,
  ],
  templateUrl: './employee-account-limits.component.html',
  styleUrls: ['./employee-account-limits.component.scss'],
})
export class EmployeeAccountLimitsPage implements OnInit {
  private accountAdminService = inject(AccountAdminService);
  private translate = inject(TranslateService);

  accounts = signal<BankAccountAdmin[]>([]);
  selectedAccountId = signal<number | null>(null);
  isLoadingAccounts = signal<boolean>(true);
  isLoadingLimits = signal<boolean>(false);

  selectedAccount = computed(() =>
    this.accounts().find((a) => a.id === this.selectedAccountId()) ?? null
  );

  customerInitials = computed(() => initialsOf(this.selectedAccount()?.ownerFullName ?? ''));

  isAccountEditable = computed(() => this.selectedAccount()?.status === 'ACTIVE');

  singleTransactionLimit = signal(0);
  dailyWithdrawalLimit = signal(0);
  monthlyTransferLimit = signal(0);

  originalSingleTransactionLimit = signal(0);
  originalDailyWithdrawalLimit = signal(0);
  originalMonthlyTransferLimit = signal(0);

  dailyWithdrawalUsed = signal(0);
  monthlyTransferUsed = signal(0);
  limitsUpdatedAt = signal<string | null>(null);

  dailyUsagePercent = computed(() => usagePercent(this.dailyWithdrawalUsed(), this.dailyWithdrawalLimit()));
  monthlyUsagePercent = computed(() => usagePercent(this.monthlyTransferUsed(), this.monthlyTransferLimit()));

  hasUnsavedChanges = computed(() =>
    this.singleTransactionLimit() !== this.originalSingleTransactionLimit() ||
    this.dailyWithdrawalLimit() !== this.originalDailyWithdrawalLimit() ||
    this.monthlyTransferLimit() !== this.originalMonthlyTransferLimit()
  );

  isSaving = signal(false);
  isSaved = signal(false);
  isChangingStatus = signal(false);
  errorMessage = signal<string | null>(null);

  private static readonly SUPERVISOR_AUTHORIZATION_THRESHOLD = 10000;
  supervisorAuthorizationConfirmed = signal(false);

  requiresSupervisorAuthorization = computed(() =>
    this.singleTransactionLimit() > EmployeeAccountLimitsPage.SUPERVISOR_AUTHORIZATION_THRESHOLD ||
    this.dailyWithdrawalLimit() > EmployeeAccountLimitsPage.SUPERVISOR_AUTHORIZATION_THRESHOLD ||
    this.monthlyTransferLimit() > EmployeeAccountLimitsPage.SUPERVISOR_AUTHORIZATION_THRESHOLD
  );

  canSave = computed(() =>
    this.isAccountEditable() && !this.isSaving() && (!this.requiresSupervisorAuthorization() || this.supervisorAuthorizationConfirmed())
  );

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
        this.errorMessage.set(this.translate.instant('employee.accountLimits.errors.loadAccountsFailed'));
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
        this.supervisorAuthorizationConfirmed.set(false);
      },
      error: () => {
        this.errorMessage.set(this.translate.instant('employee.accountLimits.errors.loadLimitsFailed'));
        this.isLoadingLimits.set(false);
      },
    });
  }

  resetChanges(): void {
    this.singleTransactionLimit.set(this.originalSingleTransactionLimit());
    this.dailyWithdrawalLimit.set(this.originalDailyWithdrawalLimit());
    this.monthlyTransferLimit.set(this.originalMonthlyTransferLimit());
    this.supervisorAuthorizationConfirmed.set(false);
  }

  onSupervisorConfirmToggle(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.supervisorAuthorizationConfirmed.set(input.checked);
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
        this.errorMessage.set(
          err?.error?.message ?? this.translate.instant('employee.accountLimits.errors.updateStatusFailed')
        );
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

    if (this.requiresSupervisorAuthorization() && !this.supervisorAuthorizationConfirmed()) {
      this.errorMessage.set(
        this.translate.instant('employee.accountLimits.errors.supervisorConfirmationRequired')
      );
      return;
    }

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
          this.supervisorAuthorizationConfirmed.set(false);
          setTimeout(() => this.isSaved.set(false), 2000);
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(
            err?.error?.message ?? this.translate.instant('employee.accountLimits.errors.saveLimitsFailed')
          );
        },
      });
  }
}
