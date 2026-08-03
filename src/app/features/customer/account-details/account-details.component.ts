import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { BankAccountService } from '../../../core/bank-account/services/bank-account.service';
import {
  AccountLimits,
  DepositType,
} from '../../../core/bank-account/models/bank-account-admin.model';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { Transaction } from '../../../core/transaction/models/transaction.model';
import { BankAccount } from '../../../core/bank-account/models/bank-account.model';
import { AccountDetailsSkeleton } from './account-details-skeleton/account-details-skeleton.component';
import { AccountSelectorModal } from './account-selector-modal/account-selector-modal.component';
import { NewAccountModal } from './new-account-modal/new-account-modal.component';
import { DepositModal } from './deposit-modal/deposit-modal.component';
import { ManageAccountModal } from './manage-account-modal/manage-account-modal.component';
import { BalanceCard } from './balance-card/balance-card.component';
import { AccountTransactionList } from './account-transaction-list/account-transaction-list.component';
import { AccountLimitsCard } from './account-limits-card/account-limits-card.component';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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
    AccountLimitsCard,
    TranslatePipe,
  ],
  templateUrl: './account-details.component.html',
  styleUrls: ['./account-details.component.scss'],
})
export class AccountDetailsPage implements OnInit {
  constructor(private router: Router) {}
  private keycloakService = inject(KeycloakService);
  private translate = inject(TranslateService);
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

  otherActiveAccounts = computed(() =>
    this.accounts().filter((acc) => acc.id !== this.account()?.id && acc.status === 'ACTIVE'),
  );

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
      error: () => this.isLoading.set(false),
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
        this.openAccountError.set(
          this.translate.instant('accountDetails.errors.invalidInitialBalance'),
        );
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
        this.openAccountError.set(
          this.translate.instant('accountDetails.errors.openAccountFailed'),
        );
      },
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

  confirmDeposit(payload: {
    amount: string;
    depositType: string;
    itemsCount: string;
    description: string;
  }): void {
    const acc = this.account();
    if (!acc) return;

    if (acc.status !== 'ACTIVE') {
      this.depositError.set(this.translate.instant('accountDetails.errors.notActiveDeposit'));
      return;
    }

    const depositType = payload.depositType as DepositType;

    const amount = parseFloat(payload.amount?.replace(',', '.'));
    if (isNaN(amount) || amount < 0.01) {
      this.depositError.set(this.translate.instant('accountDetails.errors.invalidAmount'));
      return;
    }

    const itemsCount = parseInt(payload.itemsCount, 10);
    if (isNaN(itemsCount) || itemsCount < 1) {
      this.depositError.set(this.translate.instant('accountDetails.errors.invalidItemsCount'));
      return;
    }

    this.isDepositing.set(true);
    this.depositError.set(null);
    this.transactionService
      .depositToAccount({
        iban: acc.iban,
        amount,
        depositType,
        itemsCount,
        description: payload.description?.trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.isDepositing.set(false);
          this.isDepositModalOpen.set(false);
          this.loadDashboardData();
        },
        error: () => {
          this.isDepositing.set(false);
          this.depositError.set(this.translate.instant('accountDetails.errors.depositFailed'));
        },
      });
  }

  openManageModal(): void {
    this.closeAccountError.set(null);
    this.isManageModalOpen.set(true);
  }

  closeManageModal(): void {
    this.closeAccountError.set(null);
    this.isManageModalOpen.set(false);
  }

  confirmCloseAccount(targetIban: string): void {
    const acc = this.account();
    if (!acc) return;

    if (acc.balance !== 0) {
      if (!targetIban) {
        this.closeAccountError.set(
          this.translate.instant('accountDetails.errors.selectTargetAccount'),
        );
        return;
      }

      this.isClosingAccount.set(true);
      this.closeAccountError.set(null);
      this.transactionService
        .internalTransfer({
          sourceIban: acc.iban,
          targetIban,
          amount: acc.balance,
          description: 'Account closure balance transfer',
        })
        .subscribe({
          next: () => this.closeAccountAfterTransfer(acc.id),
          error: (err: HttpErrorResponse) => {
            this.isClosingAccount.set(false);
            this.closeAccountError.set(
              this.extractErrorMessage(
                err,
                this.translate.instant('accountDetails.errors.transferFailed'),
              ),
            );
          },
        });
      return;
    }

    this.isClosingAccount.set(true);
    this.closeAccountError.set(null);
    this.bankAccountService.closeAccount(acc.id).subscribe({
      next: () => {
        this.isClosingAccount.set(false);
        this.closeManageModal();
        this.loadDashboardData();
      },
      error: (err: HttpErrorResponse) => {
        this.isClosingAccount.set(false);
        this.closeAccountError.set(
          this.extractErrorMessage(
            err,
            this.translate.instant('accountDetails.errors.openAccountFailed'),
          ),
        );
      },
    });
  }

  private closeAccountAfterTransfer(accountId: number): void {
    this.bankAccountService.closeAccount(accountId).subscribe({
      next: () => {
        this.isClosingAccount.set(false);
        this.closeManageModal();
        this.loadDashboardData();
      },
      error: (err: HttpErrorResponse) => {
        this.isClosingAccount.set(false);
        this.closeAccountError.set(
          this.translate.instant('accountDetails.errors.partialCloseFailure', {
            message: this.extractErrorMessage(
              err,
              this.translate.instant('accountDetails.errors.tryAgain'),
            ),
          }),
        );
      },
    });
  }

  private extractErrorMessage(err: HttpErrorResponse, fallback: string): string {
    return err.error?.message || fallback;
  }

  private loadTransfers(accountId: number, iban: string): void {
    this.transactionService.getUserTransfers(accountId, iban).subscribe({
      next: (transfers) => {
        this.transactions.set(transfers);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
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
      },
    });
  }

  goToDetail(transactionId: string): void {
    this.router.navigate(['/transactions', transactionId, 'details']);
  }

  downloadAccountStatement(): void {
    const acc = this.account();
    if (!acc) return;

    const user = this.keycloakService.userProfile();
    const holderName =
      [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.username || '';
    const rows = this.transactions();

    const doc = new jsPDF();
    const t = (key: string) => this.translate.instant('accountDetails.statement.' + key);

    doc.setFontSize(18);
    doc.text(t('title'), 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`${t('generatedOn')} ${new Date().toLocaleDateString('en-GB')}`, 14, 27);

    doc.setDrawColor(220);
    doc.line(14, 32, 196, 32);

    doc.setFontSize(10);
    doc.setTextColor(20);
    doc.text(`${t('accountHolder')}: ${holderName}`, 14, 40);
    doc.text(`${t('accountType')}: ${acc.bankAccountType}`, 14, 46);
    doc.text(`${t('iban')}: ${acc.iban}`, 14, 52);
    doc.text(`${t('status')}: ${acc.status}`, 14, 58);

    doc.setFontSize(12);
    doc.text(
      `${t('currentBalance')}: ${acc.balance.toLocaleString('en-GB', { style: 'currency', currency: 'EUR' })}`,
      120,
      46,
    );

    autoTable(doc, {
      startY: 66,
      head: [[t('date'), t('description'), t('category'), t('status'), t('amount')]],
      body: rows.map((tx) => [
        tx.date,
        tx.title,
        tx.category,
        tx.status ?? t('completed'),
        `${tx.incoming ? '+' : '-'}${tx.amount.toFixed(2)} EUR`,
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [30, 64, 175] },
    });

    doc.save(`statement-${acc.iban}.pdf`);
  }
}
