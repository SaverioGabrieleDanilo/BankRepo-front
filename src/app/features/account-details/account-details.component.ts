import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { BankAccountService } from '../../core/bank-account/services/bank-account.service';
import { AccountLimits, DepositType } from '../../core/bank-account/models/bank-account-admin.model';
import { TransactionService } from '../../core/transaction/services/transaction.service';
import { Transaction } from '../../core/transaction/models/transaction.model';
import { BankAccount } from '../../core/bank-account/models/bank-account.model';
import { AccountDetailsSkeleton } from './account-details-skeleton/account-details-skeleton.component';
import { AccountSelectorModal } from './account-selector-modal/account-selector-modal.component';
import { NewAccountModal } from './new-account-modal/new-account-modal.component';
import { DepositModal } from './deposit-modal/deposit-modal.component';
import { ManageAccountModal } from './manage-account-modal/manage-account-modal.component';
import { BalanceCard } from './balance-card/balance-card.component';
import { AccountTransactionList } from './account-transaction-list/account-transaction-list.component';
import { AccountLimitsCard } from './account-limits-card/account-limits-card.component';

@Component({
  selector: 'app-account-detail',
  standalone: true,
  imports: [
    AccountDetailsSkeleton,
    AccountSelectorModal,
    NewAccountModal,
    DepositModal,
    ManageAccountModal,
    BalanceCard,
    AccountTransactionList,
    AccountLimitsCard
  ],
  templateUrl: './account-details.component.html',
  styleUrls: ['./account-details.component.scss']
})
export class AccountDetailsPage implements OnInit {
  constructor(private router: Router) {}
  private transactionService = inject(TransactionService);
  private bankAccountService = inject(BankAccountService);

  accounts = signal<BankAccount[]>([]);
  account = signal<BankAccount | null>(null);
  transactions = signal<Transaction[]>([]);
  isLoading = signal<boolean>(true);

  limits = signal<AccountLimits | null>(null);
  isLoadingLimits = signal<boolean>(false);

  isModalOpen = signal(false);
  isNewAccountModalOpen = signal(false);
  isOpeningAccount = signal<boolean>(false);
  openAccountError = signal<string | null>(null);

  isDepositModalOpen = signal(false);
  isDepositing = signal<boolean>(false);
  depositError = signal<string | null>(null);

  isManageModalOpen = signal(false);
  isClosingAccount = signal<boolean>(false);
  closeAccountError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading.set(true);
    this.bankAccountService.getUserAccountsReal().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        if (accounts.length > 0) this.selectAccount(accounts[0]);
        else this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  selectAccount(acc: BankAccount): void {
    this.account.set(acc);
    this.isModalOpen.set(false);
    this.isLoading.set(true);
    this.loadTransfers(acc.id, acc.iban);
    this.loadLimits(acc.id);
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

  confirmDeposit(payload: { amount: string; depositType: string; itemsCount: string; description: string }): void {
    const acc = this.account();
    if (!acc) return;

    if (acc.status !== 'ACTIVE') {
      this.depositError.set('This account is not yet active. You will be able to deposit once it is approved.');
      return;
    }

    const depositType = payload.depositType as DepositType;

    const amount = parseFloat(payload.amount?.replace(',', '.'));
    if (isNaN(amount) || amount < 0.01) {
      this.depositError.set('Enter a valid amount.');
      return;
    }

    const itemsCount = parseInt(payload.itemsCount, 10);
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
      description: payload.description?.trim() || undefined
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

    if (acc.balance !== 0) {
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

  goToDetail(transactionId: string): void {
    this.router.navigate(['/transactions', transactionId, 'details']);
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
}
