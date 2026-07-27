import { Component, input, computed } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';

// Import the unified Transaction interface
import { Transaction } from '../../../core/transaction/models/transaction.model';

@Component({
  selector: 'app-activity-item',
  standalone: true,
  imports: [CommonModule, CurrencyPipe],
  templateUrl: './activity-item.component.html',
  styleUrls: ['./activity-item.component.scss'],
})
export class ActivityItem {
  // We now accept the unified Transaction model
  transaction = input.required<Transaction>();

  // Compute the icon: use the one provided by the service, or a default arrow
  icon = computed(() => {
    const tx = this.transaction();
    
    if (tx.icon) {
      return tx.icon;
    }
    
    return tx.incoming ? 'south_east' : 'north_east';
  });
}