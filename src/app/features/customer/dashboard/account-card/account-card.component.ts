import { Component, input, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

// Define the exact interface this visual component needs
export interface Account {
  name: string;
  iban: string;
  balanceContable: number;
  balanceAvailable: number;
  type: 'checking' | 'savings' | 'investment';
}

@Component({
  selector: 'app-account-card',
  standalone: true,
  imports: [CurrencyPipe, TranslatePipe],
  templateUrl: './account-card.component.html',
  styleUrls: ['./account-card.component.scss'],
})
export class AccountCard {
  // Receives the visually mapped "Account" object
  account = input.required<Account>();

  // Highlighted variant (primary account) used in the side-by-side desktop layout
  highlighted = input<boolean>(false);

  // Calculates and formats the masked IBAN
  maskedIban = computed(() => {
    const rawIban = this.account().iban;
    if (rawIban.length < 10) return rawIban;
    return `${rawIban.substring(0, 4)} **** **** ${rawIban.substring(rawIban.length - 4)}`;
  });
}
