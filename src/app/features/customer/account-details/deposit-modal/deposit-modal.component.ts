import { Component, input, output } from '@angular/core';
import { BottomSheet } from '../bottom-sheet/bottom-sheet.component';

@Component({
  selector: 'app-deposit-modal',
  standalone: true,
  imports: [BottomSheet],
  templateUrl: './deposit-modal.component.html',
  styleUrls: ['./deposit-modal.component.scss']
})
export class DepositModal {
  isOpen = input<boolean>(false);
  accountStatus = input<string | null>(null);
  isLoading = input<boolean>(false);
  error = input<string | null>(null);

  closed = output<void>();
  confirmed = output<{ amount: string; depositType: string; itemsCount: string; description: string }>();

  close(): void {
    this.closed.emit();
  }

  confirm(amount: string, depositType: string, itemsCount: string, description: string): void {
    this.confirmed.emit({ amount, depositType, itemsCount, description });
  }
}
