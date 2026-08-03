import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-transaction-history-skeleton',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './transaction-history-skeleton.component.html',
  styleUrl: './transaction-history-skeleton.component.scss',
})
export class TransactionHistorySkeleton {}
