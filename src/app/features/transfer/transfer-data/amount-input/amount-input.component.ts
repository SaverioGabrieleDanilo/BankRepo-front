import { Component, model, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-amount-input',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="form-field amount-field">
      <label for="amount">Amount</label>
      <div class="input-container amount-container">
        <span class="currency-symbol">€</span>
        <input type="text" inputmode="decimal" class="form-control" placeholder="0,00" 
               [value]="amountDisplay()"
               (input)="onAmountInput($event)" 
               (blur)="formatAmountOnBlur()">
      </div>

      @if (limitExceeded()) {
        <div class="alert-box error">
          <span class="material-symbols-outlined">warning</span>
          <p>Limit Exceeded: Your single transaction limit is € 5,000.00.</p>
        </div>
      }
    </div>
  `,
  styleUrls: ['./amount-input.component.scss']
})
export class AmountInputComponent {
  // Il model() crea un two-way binding. Dal padre lo userai con [(amount)]="padreAmount"
  amount = model<number | null>(null);
  
  amountDisplay = signal<string>('');

  limitExceeded = computed(() => {
    const currentAmount = this.amount();
    return currentAmount !== null && currentAmount > 5000;
  });

  onAmountInput(event: Event) {
    const inputElement = event.target as HTMLInputElement;
    let rawValue = inputElement.value;

    rawValue = rawValue.replace(/\./g, ',');
    rawValue = rawValue.replace(/[^0-9,]/g, '');

    const parts = rawValue.split(',');
    if (parts.length > 2) rawValue = parts[0] + ',' + parts.slice(1).join('');
    if (parts.length === 2 && parts[1].length > 2) {
      rawValue = parts[0] + ',' + parts[1].substring(0, 2);
    }

    inputElement.value = rawValue;
    this.amountDisplay.set(rawValue);

    const parseableValue = rawValue.replace(',', '.');
    const numericValue = parseFloat(parseableValue);

    // Aggiorna il model() che a sua volta aggiornerà il Signal nel componente padre
    this.amount.set(!isNaN(numericValue) ? numericValue : null);
  }

  formatAmountOnBlur() {
    const currentAmount = this.amount();
    if (currentAmount !== null) {
      const formatted = currentAmount.toLocaleString('it-IT', {
        minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false,
      });
      this.amountDisplay.set(formatted);
    }
  }
}