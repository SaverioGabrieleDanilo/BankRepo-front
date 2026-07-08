import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

//interfaccia dummy da aggiornare
export interface Account {
  name: string;
  iban: string;
  balanceContable: number;
  balanceAvailable: number;
  type: 'checking' | 'savings' | 'investment'; // Utile per cambiare l'icona/colore
}

@Component({
  selector: 'app-account-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './account-card.component.html',
  styleUrls: ['./account-card.component.scss'],
})
export class AccountCard {
  // Input definito con la nuova sintassi Angular
  account = input.required<Account>();
}
