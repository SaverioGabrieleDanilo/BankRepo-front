import { Component, signal, computed } from '@angular/core';
import { Account, AccountCard } from './account-card/account-card.component';
import { ActivityItem, Activity } from './activity-item/activity-item.component';
import { AbsPipe } from '../../shared/pipes/abs.pipe';
import { CurrencyPipe } from '@angular/common';

interface OverviewData {
  userName: string;
  totalNetWorth: number;
  trendPercentage: number;
  monthlyIncome: number;
  monthlyExpenses: number;
}

@Component({
  selector: 'app-dashboard.component',
  imports: [AccountCard, ActivityItem, AbsPipe, CurrencyPipe],
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  data = signal<OverviewData>({
    userName: 'Alessandro',
    totalNetWorth: 124560.82,
    trendPercentage: 2.4,
    monthlyIncome: 12400.0,
    monthlyExpenses: 4210.5,
  });

  // Signal calcolato per gestire l'icona e il colore del trend
  isTrendPositive = computed(() => this.data().trendPercentage >= 0);

  myAccounts = signal<Account[]>([
    {
      name: 'Main Checking',
      iban: 'US 45 1023 **** 4920',
      balanceContable: 85210.33,
      balanceAvailable: 84900.0,
      type: 'checking',
    },
    {
      name: 'High-Yield Savings',
      iban: 'US 89 2201 **** 1182',
      balanceContable: 39660.82,
      balanceAvailable: 39660.82,
      type: 'savings',
    },
  ]);

  myActivity = signal<Activity[]>([
    {
      name: 'Apple Store',
      date: 'Today, 2:45 PM',
      amount: 1299.0,
      icon: 'shopping_bag',
      isIncoming: false,
    },
    {
      name: 'Salary Deposit',
      date: 'Sep 28, 9:00 AM',
      amount: 6400.0,
      icon: 'arrow_downward',
      isIncoming: true,
    },
  ]);
}
