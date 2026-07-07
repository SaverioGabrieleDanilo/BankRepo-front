import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

// Interfaccia per il modello dati
interface AccountData {
  name: string;
  iban: string;
  availableBalance: number;
  accountingBalance: number;
  interestEarned: number;
}

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './account.component.html',
  styleUrls: ['./account.component.scss']
})
export class AccountPage {
  
  // --- SIGNALS DI STATO ---
  // In un'app reale, questi dati arriverebbero da un servizio tramite chiamata HTTP
  account = signal<AccountData>({
    name: 'Conto Corrente Premium',
    iban: 'IT 89 Z 01234 12345 000000123456',
    availableBalance: 12450.80,
    accountingBalance: 12510.00,
    interestEarned: 42.15
  });

  // Signal calcolato per la barra di progressione (limite singola transazione)
  // Esempio: limite 5000, speso 1000
  transactionUsage = signal(20); 

  // --- AZIONI ---
  onBack(): void {
    window.history.back();
  }

  editLimits(): void {
    console.log('Navigazione verso modifica massimali...');
  }

  downloadStatement(): void {
    console.log('Download estratto conto...');
  }
}