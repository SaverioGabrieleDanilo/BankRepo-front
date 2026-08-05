import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';

// UI sub-components
import { Welcome } from './welcome/welcome.component';
import { BalanceOverview } from './balance-overview/balance-overview.component';
import { AccountsSection } from './accounts-section/accounts-section.component';
import { PerformanceChart } from './performance-chart/performance-chart.component';
import { ActivitySection } from './activity-section/activity-section.component';
import { QuickSend } from './quick-send/quick-send.component';
import { DashboardSkeleton } from './dashboard-skeleton/dashboard-skeleton.component';
import { ErrorState } from '../../../shared/components/error-state/error-state.component';
import { Account } from './account-card/account-card.component';

// Core services and models
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { BankAccountService } from '../../../core/bank-account/services/bank-account.service';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { Transaction } from '../../../core/transaction/models/transaction.model';
import { BankAccount } from '../../../core/bank-account/models/bank-account.model';

interface OverviewData {
  trendPercentage: number;
  monthlyIncome: number;
  monthlyExpenses: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    Welcome,
    BalanceOverview,
    AccountsSection,
    PerformanceChart,
    ActivitySection,
    QuickSend,
    DashboardSkeleton,
    ErrorState,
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
      balanceContable: acc.ledgerBalance,
      balanceAvailable: acc.balance,
      // The API doesn't expose a savings/checking distinction, so this is a
      // presentation-only heuristic to vary the account card styling.
      type: acc.balance > 50000 ? 'savings' : 'checking',
    }));
  });

  // Total net worth
  totalNetWorth = computed(() => {
    const rawAccounts = this.accountsResource.value() ?? [];
    return rawAccounts.reduce((sum, acc) => sum + acc.balance, 0);
  });
}
