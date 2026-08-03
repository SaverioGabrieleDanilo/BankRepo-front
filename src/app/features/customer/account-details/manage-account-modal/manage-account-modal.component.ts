import { Component, effect, input, output, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BankAccount } from '../../../../core/bank-account/models/bank-account.model';
import { BottomSheet } from '../bottom-sheet/bottom-sheet.component';

@Component({
  selector: 'app-manage-account-modal',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, BottomSheet],
  templateUrl: './manage-account-modal.component.html',
  styleUrls: ['./manage-account-modal.component.scss']
})
export class ManageAccountModal {
  isOpen = input<boolean>(false);
  account = input<BankAccount | null>(null);
  isClosing = input<boolean>(false);
  error = input<string | null>(null);
  otherAccounts = input<BankAccount[]>([]);

  closed = output<void>();
  closeConfirmed = output<string>();

  closeTargetIban = signal<string>('');

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.closeTargetIban.set('');
      }
    });
  }

  onTargetChange(event: Event): void {
    this.closeTargetIban.set((event.target as HTMLSelectElement).value);
  }

  close(): void {
    this.closed.emit();
  }

  confirmClose(): void {
    this.closeConfirmed.emit(this.closeTargetIban());
  }
}
