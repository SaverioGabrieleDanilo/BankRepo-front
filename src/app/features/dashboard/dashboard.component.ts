import { Component, signal, computed, inject } from '@angular/core';
import { AccountCard } from './account-card/account-card.component';
import { ActivityItem } from './activity-item/activity-item.component';
import { AbsPipe } from '../../shared/pipes/abs.pipe';
import { CurrencyPipe } from '@angular/common';
import { KeycloakService } from '../../core/auth/keycloak.service';
import { DashboardService, BankAccountBackend } from './services/dashboard.service';
import { rxResource } from '@angular/core/rxjs-interop';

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

@Component({
  selector: 'app-dashboard',
  imports: [AccountCard, ActivityItem, AbsPipe, CurrencyPipe],
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  protected keycloakService = inject(KeycloakService);
  private dashboardService = inject(DashboardService);

  // Risorse reattive per conti e transazioni
  accountsResource = rxResource({
    stream: () => this.dashboardService.getAccounts(),
  });

  transactionsResource = rxResource({
    stream: () => this.dashboardService.getTransactions(),
  });

  recentTransactions = computed(() => {
    const allTransactions = this.transactionsResource.value() ?? [];

    // Creiamo una copia per non mutare l'array originale e ordiniamo per data decrescente
    return [...allTransactions]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  });

  // Calcola dinamicamente Income, Expenses e Trend in base alle transazioni reali
  data = computed<OverviewData>(() => {
    const transactions = this.transactionsResource.value() ?? [];

    let monthlyIncome = 0;
    let monthlyExpenses = 0;

    // Ipotizzando che le transazioni abbiano un campo 'amount' (positivo per entrate, negativo per uscite)
    transactions.forEach((tx) => {
      if (tx.amount > 0) {
        monthlyIncome += tx.amount;
      } else {
        monthlyExpenses += Math.abs(tx.amount); // Sommiamo come valore assoluto
      }
    });

    // Calcolo di un trend fittizio o reale (es. rapporto entrate/uscite o un valore di default se non ci sono dati)
    const totalDiff = monthlyIncome - monthlyExpenses;
    const trendPercentage = monthlyIncome > 0 ? (totalDiff / monthlyIncome) * 100 : 0;

    return {
      trendPercentage: Number(trendPercentage.toFixed(1)),
      monthlyIncome,
      monthlyExpenses,
    };
  });

  mappedAccounts = computed<Account[]>(() => {
    const rawAccounts = this.accountsResource.value() ?? [];
    return rawAccounts.map((acc: BankAccountBackend) => ({
      name: acc.statusName === 'IN_ATTESA' ? 'Conto in Attivazione' : 'Conto Principale',
      iban: acc.iban,
      balanceContable: acc.contableBalance,
      balanceAvailable: acc.balance,
      type: acc.balance > 50000 ? 'savings' : 'checking',
    }));
  });

  totalNetWorth = computed(() => {
    const rawAccounts = this.accountsResource.value() ?? [];
    return rawAccounts.reduce((sum, acc) => sum + acc.balance, 0);
  });

  isTrendPositive = computed(() => this.data().trendPercentage >= 0);
  absoluteTrendPercentage = computed(() => Math.abs(this.data().trendPercentage));
}
