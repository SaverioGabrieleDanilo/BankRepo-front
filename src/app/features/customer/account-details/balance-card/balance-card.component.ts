import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { BankAccount } from '../../../../core/bank-account/models/bank-account.model';

@Component({
  selector: 'app-balance-card',
  standalone: true,
  imports: [CurrencyPipe, TranslatePipe],
  templateUrl: './balance-card.component.html',
  styleUrls: ['./balance-card.component.scss']
})
export class BalanceCard {
  account = input<BankAccount | null>(null);
  hasAccounts = input<boolean>(false);

  openSelector = output<void>();
  openNewAccount = output<void>();

  onCardClick(): void {
    if (this.hasAccounts()) {
      this.openSelector.emit();
    }
  }

  onNewAccountClick(): void {
    this.openNewAccount.emit();
  }
}
