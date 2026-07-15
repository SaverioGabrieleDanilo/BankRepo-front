import { Component, signal, computed, inject } from '@angular/core';
import { AccountCard } from './account-card/account-card.component';
import { ActivityItem } from './activity-item/activity-item.component';
import { AbsPipe } from '../../shared/pipes/abs.pipe';
import { CurrencyPipe } from '@angular/common';
import { KeycloakService } from '../../core/auth/keycloak.service';
import { DashboardService, BankAccountBackend } from './services/dashboard.service'; // Importiamo servizio e interfaccia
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
  private dashboardService = inject(DashboardService); // Unico servizio iniettato per i dati

  data = signal<OverviewData>({
    trendPercentage: 2.4,
    monthlyIncome: 12400.0,
    monthlyExpenses: 4210.5,
  });

  // Risorse reattive agganciate al nuovo servizio unico
  accountsResource = rxResource({
    stream: () => this.dashboardService.getAccounts()
  });

  transactionsResource = rxResource({
    stream: () => this.dashboardService.getTransactions()
  });

  mappedAccounts = computed<Account[]>(() => {
    const rawAccounts = this.accountsResource.value() ?? [];
    return rawAccounts.map((acc: BankAccountBackend) => ({
      name: acc.statusName === 'IN_ATTESA' ? 'Conto in Attivazione' : 'Conto Principale',
      iban: acc.iban,
      balanceContable: acc.contableBalance,
      balanceAvailable: acc.balance,
      type: acc.balance > 50000 ? 'savings' : 'checking'
    }));
  });

  totalNetWorth = computed(() => {
    const rawAccounts = this.accountsResource.value() ?? [];
    return rawAccounts.reduce((sum, acc) => sum + acc.balance, 0);
  });

  isTrendPositive = computed(() => this.data().trendPercentage >= 0);
  absoluteTrendPercentage = computed(() => Math.abs(this.data().trendPercentage));
}