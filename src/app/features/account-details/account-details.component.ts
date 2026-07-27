import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { DecimalPipe, CurrencyPipe } from '@angular/common';
import { BankAccountService } from '../../core/bank-account/services/bank-account.service';
import { AccountLimits } from '../../core/bank-account/models/bank-account-admin.model';
import { DepositType } from '../../core/bank-account/models/bank-account-admin.model';
import { TransactionService } from '../../core/transaction/services/transaction.service';
import { Transaction } from '../../core/transaction/models/transaction.model';
import { BankAccount } from '../../core/bank-account/models/bank-account.model';
import { Router, RouterLink } from '@angular/router';
import { AccountDetailsSkeleton } from './account-details-skeleton/account-details-skeleton.component';

@Component({
  selector: 'app-account-detail',
  standalone: true,
  imports: [DecimalPipe, CurrencyPipe, RouterLink, AccountDetailsSkeleton],
  templateUrl: './account-details.component.html',
  styleUrls: ['./account-details.component.scss']
})
export class AccountDetailsPage implements OnInit {
  constructor(private router: Router) {}
  private transactionService = inject(TransactionService);
  private bankAccountService = inject(BankAccountService);


  // State
  filters = ['All', 'Income', 'Expenses', 'Investments'];
  selectedFilter = signal<string>('All');

  accounts = signal<BankAccount[]>([]);
  account = signal<BankAccount | null>(null);
  transactions = signal<Transaction[]>([]); // The transaction must now have the "incoming" prop
  isLoading = signal<boolean>(true);
  isSelectorOpen = signal<boolean>(false);
  isModalOpen = signal(false);
  isNewAccountModalOpen = signal(false);

  limits = signal<AccountLimits | null>(null);
  isLoadingLimits = signal<boolean>(false);

  isOpeningAccount = signal<boolean>(false);
  openAccountError = signal<string | null>(null);

  isDepositModalOpen = signal(false);
  isDepositing = signal<boolean>(false);
  depositError = signal<string | null>(null);

  isManageModalOpen = signal(false);
  isClosingAccount = signal<boolean>(false);
  closeAccountError = signal<string | null>(null);

  dailyUsagePercent = computed(() =>
    this.usagePercent(this.limits()?.dailyWithdrawalUsed ?? 0, this.limits()?.dailyWithdrawalLimit ?? 0)
  );
  monthlyUsagePercent = computed(() =>
    this.usagePercent(this.limits()?.monthlyTransferUsed ?? 0, this.limits()?.monthlyTransferLimit ?? 0)
  );

  // Computed to filter and cap the list at 10 items
  filteredTransactions = computed(() => {
    const activeFilter = this.selectedFilter();
    const all = this.transactions();

    let filtered = all;

    // Filtering logic based on the new "incoming" flag from the backend
    if (activeFilter === 'Income') {
      filtered = all.filter(t => t.incoming === true);
    } else if (activeFilter === 'Expenses') {
      filtered = all.filter(t => t.incoming === false);
    } else if (activeFilter !== 'All') {
      // For other filters like "Investments", based on category or "type"
      filtered = all.filter(t => t.category === activeFilter);
    }

    // Return ONLY the last 10 transactions
    return filtered.slice(0, 10);
  });

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading.set(true);
    this.bankAccountService.getUserAccountsReal().subscribe({
      next: (conti) => {
        this.accounts.set(conti);
        if (conti.length > 0) this.selectAccount(conti[0]);
        else this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  openNewAccountModal(): void {
    this.openAccountError.set(null);
    this.isNewAccountModalOpen.set(true);
  }

  closeNewAccountModal(): void {
    this.isNewAccountModalOpen.set(false);
    this.openAccountError.set(null);
  }

  confirmNewAccount(initialBalanceInput: string): void {
    let initialBalance: number | undefined;
    if (initialBalanceInput?.trim()) {
      const parsed = parseFloat(initialBalanceInput.replace(',', '.'));
      if (isNaN(parsed) || parsed < 0) {
        this.openAccountError.set('Enter a valid initial balance.');
        return;
      }
      initialBalance = parsed;
    }

    this.isOpeningAccount.set(true);
    this.openAccountError.set(null);
    this.bankAccountService.openBankAccount(initialBalance).subscribe({
      next: () => {
        this.isOpeningAccount.set(false);
        this.isNewAccountModalOpen.set(false);
        this.loadDashboardData();
      },
      error: () => {
        this.isOpeningAccount.set(false);
        this.openAccountError.set('Unable to complete the request. Please try again later.');
      }
    });
  }

  openDepositModal(): void {
    this.depositError.set(null);
    this.isDepositModalOpen.set(true);
  }

  closeDepositModal(): void {
    this.isDepositModalOpen.set(false);
    this.depositError.set(null);
  }

  confirmDeposit(amountInput: string, depositTypeInput: string, itemsCountInput: string, description: string): void {
    const acc = this.account();
    if (!acc) return;

    if (acc.status !== 'ACTIVE') {
      this.depositError.set('This account is not yet active. You will be able to deposit once it is approved.');
      return;
    }

    const depositType = depositTypeInput as DepositType;

    const amount = parseFloat(amountInput?.replace(',', '.'));
    if (isNaN(amount) || amount < 0.01) {
      this.depositError.set('Enter a valid amount.');
      return;
    }

    const itemsCount = parseInt(itemsCountInput, 10);
    if (isNaN(itemsCount) || itemsCount < 1) {
      this.depositError.set('Enter a valid number of banknotes/checks.');
      return;
    }

    this.isDepositing.set(true);
    this.depositError.set(null);
    this.transactionService.depositToAccount({
      iban: acc.iban,
      amount,
      depositType,
      itemsCount,
      description: description?.trim() || undefined
    }).subscribe({
      next: () => {
        this.isDepositing.set(false);
        this.isDepositModalOpen.set(false);
        this.loadDashboardData();
      },
      error: () => {
        this.isDepositing.set(false);
        this.depositError.set('Unable to complete the deposit. Please try again later.');
      }
    });
  }

  openManageModal(): void {
    this.closeAccountError.set(null);
    this.isManageModalOpen.set(true);
  }

  closeManageModal(): void {
    this.isManageModalOpen.set(false);
    this.closeAccountError.set(null);
  }

  confirmCloseAccount(): void {
    const acc = this.account();
    if (!acc) return;

    if (acc.saldoDisponibile !== 0) {
      this.closeAccountError.set('Unable to close account: balance must be zero.');
      return;
    }

    this.isClosingAccount.set(true);
    this.closeAccountError.set(null);
    this.bankAccountService.closeAccount(acc.id).subscribe({
      next: () => {
        this.isClosingAccount.set(false);
        this.isManageModalOpen.set(false);
        this.loadDashboardData();
      },
      error: () => {
        this.isClosingAccount.set(false);
        this.closeAccountError.set('Unable to complete the request. Please try again later.');
      }
    });
  }

  selectAccount(acc: BankAccount): void {
    this.account.set(acc);
    this.isSelectorOpen.set(false);
    this.isLoading.set(true);
    this.loadTransfers(acc.id, acc.iban);
    this.loadLimits(acc.id);
  }

  toggleSelector(): void {
    this.isSelectorOpen.update(v => !v);
  }

  private loadTransfers(accountId: number, iban: string): void {
    this.transactionService.getUserTransfers(accountId, iban).subscribe({
      next: (transfers) => {
        this.transactions.set(transfers);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  loadLimits(accountId: number): void {
    this.isLoadingLimits.set(true);
    this.bankAccountService.getLimits(accountId).subscribe({
      next: (limits) => {
        this.limits.set(limits);
        this.isLoadingLimits.set(false);
      },
      error: () => {
        this.limits.set(null);
        this.isLoadingLimits.set(false);
      }
    });
  }

  private usagePercent(used: number, limit: number): number {
    if (limit <= 0) return 0;
    return Math.min(100, Math.round((used / limit) * 100));
  }

  setFilter(filter: string): void {
    this.selectedFilter.set(filter);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  goToDetail(transactionId: string) {
    // Navigate to /transactions/TXN-7721-0092-B882
    this.router.navigate(['/transactions', transactionId, 'details']);
  }
}