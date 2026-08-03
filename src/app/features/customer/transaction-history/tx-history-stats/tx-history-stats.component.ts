import { Component, input } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-tx-history-stats',
  standalone: true,
  imports: [CommonModule, CurrencyPipe],
  templateUrl: './tx-history-stats.component.html',
  styleUrls: ['./tx-history-stats.component.scss'],
})
export class TxHistoryStatsComponent {
  balance = input<number>(0);
  totalIncomes = input<number>(0);
  totalExpenses = input<number>(0);
  pendingCount = input<number>(0);
  pendingTotal = input<number>(0);
}
