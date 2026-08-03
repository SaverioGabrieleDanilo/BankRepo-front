import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-transaction-details-skeleton',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './transaction-details-skeleton.component.html',
  styleUrl: './transaction-details-skeleton.component.scss',
})
export class TransactionDetailsSkeleton {}
