import { Component, input, computed } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';

// Importa l'interfaccia unificata Transaction
import { Transaction } from '../../../core/transfer/models/transfer.model'; // Adegua il path se diverso

@Component({
  selector: 'app-activity-item',
  standalone: true,
  imports: [CommonModule, CurrencyPipe],
  templateUrl: './activity-item.component.html',
  styleUrl: './activity-item.component.scss',
})
export class ActivityItem {
  // Ora accettiamo il modello unificato Transaction
  transaction = input.required<Transaction>();

  // Calcoliamo l'icona: usa quella fornita dal service oppure una freccia di default
  icon = computed(() => {
    const tx = this.transaction();
    
    if (tx.icon) {
      return tx.icon;
    }
    
    return tx.incoming ? 'south_east' : 'north_east';
  });
}