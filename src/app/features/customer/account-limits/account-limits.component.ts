import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { BankAccountService } from '../../../core/bank-account/services/bank-account.service';
import { BankAccount } from '../../../core/bank-account/models/bank-account.model';
import { AccountLimits } from '../../../core/bank-account/models/bank-account-admin.model';

// Must exactly mirror the AccountLimitsRequest constraints on the backend side
// (@DecimalMin/@DecimalMax): a PUT out of range is still rejected with 400.
const LIMIT_BOUNDS = {
  singleTransactionLimit: { min: 0.01, max: 20000, labelKey: 'customer.accountLimits.labels.singleTransactionLimit' },
  dailyWithdrawalLimit: { min: 0.01, max: 10000, labelKey: 'customer.accountLimits.labels.dailyLimit' },
  monthlyTransferLimit: { min: 0.01, max: 50000, labelKey: 'customer.accountLimits.labels.monthlyLimit' },
} as const;

@Component({
  selector: 'app-customer-account-limits',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, DatePipe, TranslatePipe],
  templateUrl: './account-limits.component.html',
  styleUrls: ['./account-limits.component.scss'],
})
export class AccountLimitsPage implements OnInit {
  private accountService = inject(BankAccountService);
  private bankAccountService = inject(BankAccountService);
  private route = inject(ActivatedRoute);
  private translate = inject(TranslateService);

  bounds = LIMIT_BOUNDS;

  accounts = signal<BankAccount[]>([]);
  selectedAccountId = signal<number | null>(null);
  selectedAccount = computed(() => this.accounts().find((a) => a.id === this.selectedAccountId()) ?? null);

  isLoadingAccounts = signal(true);
  isLoadingLimits = signal(false);
  errorMessage = signal<string | null>(null);

  singleTransactionLimit = signal(0);
  dailyWithdrawalLimit = signal(0);
  monthlyTransferLimit = signal(0);

  // Values exactly as loaded from the server: needed for "Discard changes"
  // without having to contact the backend again.
  originalSingleTransactionLimit = signal(0);
  originalDailyWithdrawalLimit = signal(0);
  originalMonthlyTransferLimit = signal(0);

  dailyWithdrawalUsed = signal(0);
  monthlyTransferUsed = signal(0);
  limitsUpdatedAt = signal<string | null>(null);

  dailyUsagePercent = computed(() => this.usagePercent(this.dailyWithdrawalUsed(), this.dailyWithdrawalLimit()));
  monthlyUsagePercent = computed(() => this.usagePercent(this.monthlyTransferUsed(), this.monthlyTransferLimit()));

  hasUnsavedChanges = computed(
    () =>
      this.singleTransactionLimit() !== this.originalSingleTransactionLimit() ||
      this.dailyWithdrawalLimit() !== this.originalDailyWithdrawalLimit() ||
      this.monthlyTransferLimit() !== this.originalMonthlyTransferLimit(),
  );

  validationError = computed(() => {
    for (const key of Object.keys(LIMIT_BOUNDS) as (keyof typeof LIMIT_BOUNDS)[]) {
      const { min, max, labelKey } = LIMIT_BOUNDS[key];
      const value = this[key]();
      if (value < min || value > max) {
        return this.translate.instant('customer.accountLimits.validationMessage', {
          label: this.translate.instant(labelKey),
          min,
          max: max.toLocaleString('en-US'),
        });
      }
    }
    return null;
  });

  isSaving = signal(false);
  isSaved = signal(false);

  ngOnInit(): void {
    const requestedId = Number(this.route.snapshot.queryParamMap.get('accountId')) || null;

    this.bankAccountService.getUserAccountsReal().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        this.isLoadingAccounts.set(false);
        if (accounts.length === 0) return;
        const initial = accounts.find((a) => a.id === requestedId) ?? accounts[0];
        this.onSelectAccount(initial.id);
      },
      error: () => {
        this.isLoadingAccounts.set(false);
        this.errorMessage.set(this.translate.instant('customer.accountLimits.errors.loadAccountsFailed'));
      },
    });
  }

  onSelectAccount(accountId: number): void {
    this.selectedAccountId.set(accountId);
    this.isLoadingLimits.set(true);
    this.errorMessage.set(null);

    this.accountService.getLimits(accountId).subscribe({
      next: (limits: AccountLimits) => {
        this.singleTransactionLimit.set(limits.singleTransactionLimit);
        this.dailyWithdrawalLimit.set(limits.dailyWithdrawalLimit);
        this.monthlyTransferLimit.set(limits.monthlyTransferLimit);
        this.originalSingleTransactionLimit.set(limits.singleTransactionLimit);
        this.originalDailyWithdrawalLimit.set(limits.dailyWithdrawalLimit);
        this.originalMonthlyTransferLimit.set(limits.monthlyTransferLimit);
        this.dailyWithdrawalUsed.set(limits.dailyWithdrawalUsed);
        this.monthlyTransferUsed.set(limits.monthlyTransferUsed);
        this.limitsUpdatedAt.set(limits.updatedAt ?? null);
        this.isLoadingLimits.set(false);
      },
      error: () => {
        this.errorMessage.set(this.translate.instant('customer.accountLimits.errors.loadLimitsFailed'));
        this.isLoadingLimits.set(false);
      },
    });
  }

  private usagePercent(used: number, limit: number): number {
    if (limit <= 0) return 0;
    return Math.min(100, Math.round((used / limit) * 100));
  }

  onSingleLimitInput(event: Event): void {
    this.singleTransactionLimit.set(Number((event.target as HTMLInputElement).value) || 0);
  }

  onDailyLimitInput(event: Event): void {
    this.dailyWithdrawalLimit.set(Number((event.target as HTMLInputElement).value) || 0);
  }

  onMonthlyLimitInput(event: Event): void {
    this.monthlyTransferLimit.set(Number((event.target as HTMLInputElement).value) || 0);
  }

  resetChanges(): void {
    this.singleTransactionLimit.set(this.originalSingleTransactionLimit());
    this.dailyWithdrawalLimit.set(this.originalDailyWithdrawalLimit());
    this.monthlyTransferLimit.set(this.originalMonthlyTransferLimit());
    this.errorMessage.set(null);
  }

  saveChanges(): void {
    const accountId = this.selectedAccountId();
    if (accountId === null || this.validationError()) return;

    this.isSaving.set(true);
    this.errorMessage.set(null);

    this.accountService
      .updateLimits(accountId, {
        singleTransactionLimit: this.singleTransactionLimit(),
        dailyWithdrawalLimit: this.dailyWithdrawalLimit(),
        monthlyTransferLimit: this.monthlyTransferLimit(),
      })
      .subscribe({
        next: (limits) => {
          this.originalSingleTransactionLimit.set(this.singleTransactionLimit());
          this.originalDailyWithdrawalLimit.set(this.dailyWithdrawalLimit());
          this.originalMonthlyTransferLimit.set(this.monthlyTransferLimit());
          this.limitsUpdatedAt.set(limits.updatedAt ?? null);
          this.isSaving.set(false);
          this.isSaved.set(true);
          setTimeout(() => this.isSaved.set(false), 2000);
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMessage.set(err?.error?.message ?? this.translate.instant('customer.accountLimits.errors.saveLimitsFailed'));
        },
      });
  }
}
