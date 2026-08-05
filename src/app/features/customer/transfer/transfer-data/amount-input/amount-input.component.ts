import { Component, model, computed, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-amount-input',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './amount-input.component.html',
  styleUrls: ['./amount-input.component.scss'],
})
export class AmountInputComponent {
  amount = model<number | null>(null);
  amountDisplay = signal<string>('');

  limitExceeded = computed(() => {
    const currentAmount = this.amount();
    return currentAmount !== null && currentAmount > 5000;
  });

  constructor() {
    // Sync on load: if the initial amount already has a value (e.g. navigating back),
    // format the display text right away so the field isn't shown empty.
    effect(() => {
      const initialAmount = this.amount();
      if (initialAmount !== null && !this.amountDisplay()) {
        this.formatAmount(initialAmount);
      }
    });
  }

  onAmountInput(event: Event) {
    const inputElement = event.target as HTMLInputElement;
    let rawValue = inputElement.value;

    // Italian locale uses ',' as the decimal separator, so a typed '.' is
    // treated as the user meaning a comma rather than being stripped out.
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

    this.amount.set(!isNaN(numericValue) ? numericValue : null);
  }

  formatAmountOnBlur() {
    const currentAmount = this.amount();
    if (currentAmount !== null) {
      this.formatAmount(currentAmount);
    }
  }

  private formatAmount(value: number) {
    const formatted = value.toLocaleString('it-IT', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      useGrouping: false,
    });
    this.amountDisplay.set(formatted);
  }
}