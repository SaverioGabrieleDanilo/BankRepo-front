import { Component, signal, computed, inject, viewChild, ElementRef, effect, OnInit } from '@angular/core';
import { DecimalPipe, CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { BankAccountService } from '../../core/bank-account/services/bank-account.service';
import { AccountLimits } from '../../core/bank-account/models/bank-account-admin.model';
import { DepositType } from '../../core/bank-account/models/bank-account-admin.model';
import { TransactionService } from '../../core/transaction/services/transaction.service';
import { Transaction } from '../../core/transaction/models/transaction.model';
import { BankAccount } from '../../core/bank-account/models/bank-account.model';
import { Router, RouterLink } from '@angular/router';
import { AccountDetailsSkeleton } from './account-details-skeleton/account-details-skeleton.component';
import { KeycloakService } from '../../core/auth/keycloak.service';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-account-detail',
  standalone: true,
  imports: [DecimalPipe, CurrencyPipe, RouterLink, AccountDetailsSkeleton, TranslatePipe],
  templateUrl: './account-details.component.html',
  styleUrls: ['./account-details.component.scss']
})
export class AccountDetailsPage implements OnInit {
  constructor(private router: Router) {
    effect(() => {
      if (this.isManageModalOpen()) {
        queueMicrotask(() => this.manageDialogRef()?.nativeElement.focus());
      }
    });
  }
  private transactionService = inject(TransactionService);
  private bankAccountService = inject(BankAccountService);
  private keycloakService = inject(KeycloakService);
  private translate = inject(TranslateService);

  manageDialogRef = viewChild<ElementRef<HTMLElement>>('manageDialog');
  private manageTriggerEl: HTMLElement | null = null;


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
  closeTargetIban = signal<string>('');

  otherActiveAccounts = computed(() =>
    this.accounts().filter(acc => acc.id !== this.account()?.id && acc.status === 'ACTIVE')
  );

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
        this.openAccountError.set(this.translate.instant('accountDetails.errors.invalidInitialBalance'));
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
        this.openAccountError.set(this.translate.instant('accountDetails.errors.openAccountFailed'));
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
      this.depositError.set(this.translate.instant('accountDetails.errors.notActiveDeposit'));
      return;
    }

    const depositType = depositTypeInput as DepositType;

    const amount = parseFloat(amountInput?.replace(',', '.'));
    if (isNaN(amount) || amount < 0.01) {
      this.depositError.set(this.translate.instant('accountDetails.errors.invalidAmount'));
      return;
    }

    const itemsCount = parseInt(itemsCountInput, 10);
    if (isNaN(itemsCount) || itemsCount < 1) {
      this.depositError.set(this.translate.instant('accountDetails.errors.invalidItemsCount'));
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
        this.depositError.set(this.translate.instant('accountDetails.errors.depositFailed'));
      }
    });
  }

  openManageModal(): void {
    this.manageTriggerEl = document.activeElement as HTMLElement;
    this.closeAccountError.set(null);
    this.closeTargetIban.set('');
    this.isManageModalOpen.set(true);
  }

  closeManageModal(): void {
    this.closeAccountError.set(null);
    this.dismissManageModal();
  }

  private dismissManageModal(): void {
    this.isManageModalOpen.set(false);
    this.manageTriggerEl?.focus();
    this.manageTriggerEl = null;
  }

  onCloseTargetChange(event: Event): void {
    this.closeTargetIban.set((event.target as HTMLSelectElement).value);
  }

  confirmCloseAccount(): void {
    const acc = this.account();
    if (!acc) return;

    if (acc.balance !== 0) {
      const targetIban = this.closeTargetIban();
      if (!targetIban) {
        this.closeAccountError.set(this.translate.instant('accountDetails.errors.selectTargetAccount'));
        return;
      }

      this.isClosingAccount.set(true);
      this.closeAccountError.set(null);
      this.transactionService.giroconto({
        sourceIban: acc.iban,
        targetIban,
        amount: acc.balance,
        description: 'Account closure balance transfer',
      }).subscribe({
        next: () => this.closeAccountAfterTransfer(acc.id),
        error: (err: HttpErrorResponse) => {
          this.isClosingAccount.set(false);
          this.closeAccountError.set(this.extractErrorMessage(err, this.translate.instant('accountDetails.errors.transferFailed')));
        }
      });
      return;
    }

    this.isClosingAccount.set(true);
    this.closeAccountError.set(null);
    this.bankAccountService.closeAccount(acc.id).subscribe({
      next: () => {
        this.isClosingAccount.set(false);
        this.dismissManageModal();
        this.loadDashboardData();
      },
      error: (err: HttpErrorResponse) => {
        this.isClosingAccount.set(false);
        this.closeAccountError.set(this.extractErrorMessage(err, this.translate.instant('accountDetails.errors.openAccountFailed')));
      }
    });
  }

  private closeAccountAfterTransfer(accountId: number): void {
    this.bankAccountService.closeAccount(accountId).subscribe({
      next: () => {
        this.isClosingAccount.set(false);
        this.dismissManageModal();
        this.loadDashboardData();
      },
      error: (err: HttpErrorResponse) => {
        this.isClosingAccount.set(false);
        this.closeAccountError.set(
          this.translate.instant('accountDetails.errors.partialCloseFailure', {
            message: this.extractErrorMessage(err, this.translate.instant('accountDetails.errors.tryAgain')),
          }),
        );
      }
    });
  }

  private extractErrorMessage(err: HttpErrorResponse, fallback: string): string {
    return err.error?.message || fallback;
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

  filterLabelKey(filter: string): string {
    return 'accountDetails.filters.' + filter.toLowerCase();
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  goToDetail(transactionId: string) {
    // Navigate to /transactions/TXN-7721-0092-B882
    this.router.navigate(['/transactions', transactionId, 'details']);
  }

  downloadAccountStatement(): void {
    const acc = this.account();
    if (!acc) return;

    const user = this.keycloakService.userProfile();
    const holderName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.username || '';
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
    doc.text(`${t('currentBalance')}: ${acc.balance.toLocaleString('en-GB', { style: 'currency', currency: 'EUR' })}`, 120, 46);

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