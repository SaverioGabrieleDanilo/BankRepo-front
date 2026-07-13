import { Component, signal, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';

export interface Transaction {
  id: number;
  title: string;
  category: 'Entrate' | 'Uscite' | 'Investimenti';
  date: string;
  tags: string;
  amount: number;
  icon: string;
}

@Component({
  selector: 'app-account-detail',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './account-details.component.html',
  styleUrls: ['./account-details.component.scss']
})
export class AccountDetailsPage {
  filters = ['Tutti', 'Entrate', 'Uscite', 'Investimenti'];
  selectedFilter = signal<string>('Tutti');

  transactions = signal<Transaction[]>([
    { id: 1, title: 'Amazon Retail IT', category: 'Uscite', date: 'Oggi, 14:20', tags: 'Shopping', amount: -89.90, icon: 'shopping_bag' },
    { id: 2, title: 'Stipendio Nexus Corp', category: 'Entrate', date: 'Ieri, 09:00', tags: 'Lavoro', amount: 3250.00, icon: 'payments' },
    { id: 3, title: 'Acquisto Azioni Apple (AAPL)', category: 'Investimenti', date: '10 Lug', tags: 'Trading', amount: -150.00, icon: 'show_chart' },
    { id: 4, title: 'Trattoria del Centro', category: 'Uscite', date: '22 Giu', tags: 'Food & Drink', amount: -45.00, icon: 'restaurant' },
    { id: 5, title: 'Eni Station Roma', category: 'Uscite', date: '21 Giu', tags: 'Trasporti', amount: -72.40, icon: 'local_gas_station' }
  ]);

  filteredTransactions = computed(() => {
    const activeFilter = this.selectedFilter();
    if (activeFilter === 'Tutti') {
      return this.transactions();
    }
    return this.transactions().filter(t => t.category === activeFilter);
  });

  setFilter(filter: string): void {
    this.selectedFilter.set(filter);
  }
}