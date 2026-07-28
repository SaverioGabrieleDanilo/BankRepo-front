import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';

// UI sub-components
import { AccountCard } from './account-card/account-card.component';
import { ActivityItem } from './activity-item/activity-item.component';
import { DashboardSkeleton } from './dashboard-skeleton/dashboard-skeleton.component';
import { ErrorState } from '../../shared/components/error-state/error-state.component';

// Core services and models
import { KeycloakService } from '../../core/auth/keycloak.service';
import { BankAccountService } from '../../core/bank-account/services/bank-account.service';
import { TransactionService } from '../../core/transaction/services/transaction.service';
import { Transaction } from '../../core/transaction/models/transaction.model';
import { BankAccount } from '../../core/bank-account/models/bank-account.model';

interface OverviewData {
  trendPercentage: number;
  monthlyIncome: number;
  monthlyExpenses: number;
}

export interface Account {
  name: string;
  iban: string;
  balanceContable: number;
  balanceAvailable: number;
  type: 'checking' | 'savings' | 'investment';
}

type ChartRange = '1D' | '1W' | '1M';

interface QuickContact {
  name: string;
  initials: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    AccountCard,
    ActivityItem,
    DashboardSkeleton,
    ErrorState,
    CurrencyPipe,
    RouterLink,
    TranslatePipe,
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent {
  protected keycloakService = inject(KeycloakService);
  private bankAccountService = inject(BankAccountService);
  private transactionService = inject(TransactionService);

  // Accounts resource (real data from the backend)
  accountsResource = rxResource({
    stream: () => this.bankAccountService.getUserAccountsReal(),
  });

  // Transactions resource (real data from the backend)
  transactionsResource = rxResource({
    stream: () => this.transactionService.getUserGlobalTransfersReal(),
  });

  // First 5 transactions
  recentTransactions = computed<Transaction[]>(() => {
    const allTransactions = this.transactionsResource.value() ?? [];
    return allTransactions.slice(0, 5);
  });

  // Monthly statistics calculation
  data = computed<OverviewData>(() => {
    const transactions = this.transactionsResource.value() ?? [];

    let monthlyIncome = 0;
    let monthlyExpenses = 0;

    transactions.forEach((tx) => {
      if (tx.incoming) {
        monthlyIncome += tx.amount;
      } else {
        monthlyExpenses += tx.amount;
      }
    });

    const totalDiff = monthlyIncome - monthlyExpenses;
    const trendPercentage = monthlyIncome > 0 ? (totalDiff / monthlyIncome) * 100 : 0;

    return {
      trendPercentage: Number(trendPercentage.toFixed(1)),
      monthlyIncome,
      monthlyExpenses,
    };
  });

  // Account mapping for <app-account-card>
  mappedAccounts = computed<Account[]>(() => {
    const rawAccounts = this.accountsResource.value() ?? [];
    return rawAccounts.map((acc: BankAccount) => ({
      name: acc.bankAccountType,
      iban: acc.iban,
      balanceContable: acc.contableBalance,
      balanceAvailable: acc.balance,
      type: acc.balance > 50000 ? 'savings' : 'checking',
    }));
  });

  // Total net worth
  totalNetWorth = computed(() => {
    const rawAccounts = this.accountsResource.value() ?? [];
    return rawAccounts.reduce((sum, acc) => sum + acc.balance, 0);
  });

  isTrendPositive = computed(() => this.data().trendPercentage >= 0);
  absoluteTrendPercentage = computed(() => Math.abs(this.data().trendPercentage));

  // --- "Portfolio Performance" chart (placeholder, pending real history data) ---
  private readonly chartDataByRange: Record<ChartRange, number[]> = {
    '1D': [40, 55, 45, 60, 50, 70, 65],
    '1W': [35, 50, 42, 68, 58, 90, 78],
    '1M': [30, 45, 55, 40, 65, 60, 85],
  };

  chartRanges: ChartRange[] = ['1D', '1W', '1M'];
  selectedRange = signal<ChartRange>('1W');
  chartBars = computed(() => this.chartDataByRange[this.selectedRange()]);

  selectRange(range: ChartRange): void {
    this.selectedRange.set(range);
  }

  // --- "Quick Send" (placeholder, links to the real transfer flow) ---
  quickContacts: QuickContact[] = [
    { name: 'Sara', initials: 'SA' },
    { name: 'Marco', initials: 'MA' },
    { name: 'Elena', initials: 'EL' },
  ];
}
