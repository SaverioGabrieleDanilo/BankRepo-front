import { Component, computed, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-balance-overview',
  standalone: true,
  imports: [CurrencyPipe, TranslatePipe],
  templateUrl: './balance-overview.component.html',
  styleUrls: ['./balance-overview.component.scss'],
})
export class BalanceOverview {
  totalNetWorth = input.required<number>();
  income = input.required<number>();
  expenses = input.required<number>();
  trendPercentage = input.required<number>();

  isTrendPositive = computed(() => this.trendPercentage() >= 0);
  absoluteTrendPercentage = computed(() => Math.abs(this.trendPercentage()));
}
