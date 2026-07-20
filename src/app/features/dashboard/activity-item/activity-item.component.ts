import { Component, input, computed } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';

export interface TransactionResponse {
  transactionId: number;
  amount: number;
  type: string;          // Es: 'BONIFICO', 'RICARICA', 'PRELIEVO'
  description: string;   // La causale della transazione
  createdAt: string;     // Stringa ISO (es: "2026-07-15T14:30:00")
  ibanMostrato: string;  // L'IBAN calcolato dal server
  incoming: boolean;     // true = entrata (+), false = uscita (-)
  fee?: number;          // Eventuale commissione
}

 export interface Activity {

  name: string;

  date: string;

  amount: number;

  icon: string; // Es: 'shopping_bag', 'restaurant'

  isIncoming: boolean; // Per gestire il colore (verde vs nero)

} 

@Component({
  selector: 'app-activity-card',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe],
  templateUrl: './activity-item.component.html',
  styleUrl: './activity-item.component.scss',
})
export class ActivityItem {
  // Riceviamo la transazione reale dal componente padre tramite un Signal Input obbligatorio
  transaction = input.required<TransactionResponse>();

  // Calcoliamo l'icona in modo reattivo in base al tipo di transazione
  icon = computed(() => {
    const type = this.transaction().type;
    switch (type) {
      case 'BONIFICO':
        return 'sync_alt'; // Icona frecce per bonifico
      case 'RICARICA':
        return 'phone_android'; // Ricarica telefonica
      case 'PRELIEVO':
        return 'atm';
      case 'PAGAMENTO':
        return 'shopping_bag';
      default:
        return 'payments'; // Icona di fallback (banconote)
    }
  });
}