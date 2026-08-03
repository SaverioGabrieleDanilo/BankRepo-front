import { Component, input, output, signal, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Transaction } from '../../../../core/transaction/models/transaction.model';

@Component({
  selector: 'app-account-transaction-list',
  standalone: true,
  imports: [DecimalPipe, RouterLink, TranslatePipe],
  templateUrl: './account-transaction-list.component.html',
  styleUrls: ['./account-transaction-list.component.scss']
})
export class AccountTransactionList {
  transactions = input.required<Transaction[]>();

  selectTransaction = output<string>();

  filters = ['All', 'Income', 'Expenses', 'Investments'];
  selectedFilter = signal<string>('All');

  filteredTransactions = computed(() => {
    const activeFilter = this.selectedFilter();
    const all = this.transactions();

    let filtered = all;

    if (activeFilter === 'Income') {
      filtered = all.filter(t => t.incoming === true);
    } else if (activeFilter === 'Expenses') {
      filtered = all.filter(t => t.incoming === false);
    } else if (activeFilter !== 'All') {
      filtered = all.filter(t => t.category === activeFilter);
    }

    return filtered.slice(0, 10);
  });

  setFilter(filter: string): void {
    this.selectedFilter.set(filter);
  }

  onTransactionClick(id: string): void {
    this.selectTransaction.emit(id);
  }
}
