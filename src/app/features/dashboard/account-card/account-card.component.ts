import { Component, input, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';

// Definiamo l'interfaccia esatta che serve a questo componente visuale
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
  imports: [CurrencyPipe], // Usiamo solo la CurrencyPipe
  templateUrl: './account-card.component.html',
  styleUrls: ['./account-card.component.scss'],
})

export class AccountCard {
  // CORRETTO: Riceve l'oggetto graficamente mappato "Account"
  account = input.required<Account>();

  // Variante evidenziata (conto principale) usata nel layout desktop affiancato
  highlighted = input<boolean>(false);

  // Calcola e formatta l'IBAN oscurato
  maskedIban = computed(() => {
    const rawIban = this.account().iban;
    if (rawIban.length < 10) return rawIban;
    return `${rawIban.substring(0, 4)} **** **** ${rawIban.substring(rawIban.length - 4)}`;
  });
}