import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BankAccountAdmin, DepositType } from '../../../../core/bank-account/models/bank-account-admin.model';
import { maskIban } from '../../../../shared/utils';

@Component({
  selector: 'app-admin-txn-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './admin-txn-modal.component.html',
  styleUrls: ['./admin-txn-modal.component.scss'],
})
export class AdminTxnModalComponent {
  maskIban = maskIban;

  @Input() mode: 'deposit' | 'withdraw' | null = null;
  @Input() account: BankAccountAdmin | null = null;
  @Input() isSubmitting = false;
  @Input() error: string | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() depositConfirmed = new EventEmitter<{
    amount: number;
    depositType: DepositType;
    itemsCount: number;
    description?: string;
  }>();
  @Output() withdrawConfirmed = new EventEmitter<{
    amount: number;
    description?: string;
  }>();

  localError = signal<string | null>(null);

  get displayError(): string | null {
    return this.localError() ?? this.error;
  }

  onDepositSubmit(
    event: Event,
    amountInput: string,
    depositTypeInput: string,
    itemsCountInput: string,
    description: string,
  ): void {
    event.preventDefault();
    this.localError.set(null);

    const amount = parseFloat(amountInput?.replace(',', '.'));
    if (isNaN(amount) || amount < 0.01) {
      this.localError.set('Enter a valid amount.');
      return;
    }

    const itemsCount = parseInt(itemsCountInput, 10);
    if (isNaN(itemsCount) || itemsCount < 1) {
      this.localError.set('Enter a valid number of banknotes/checks.');
      return;
    }

    this.depositConfirmed.emit({
      amount,
      depositType: depositTypeInput as DepositType,
      itemsCount,
      description: description?.trim() || undefined,
    });
  }

  onWithdrawSubmit(event: Event, amountInput: string, description: string): void {
    event.preventDefault();
    this.localError.set(null);

    const amount = parseFloat(amountInput?.replace(',', '.'));
    if (isNaN(amount) || amount < 0.01) {
      this.localError.set('Enter a valid amount.');
      return;
    }

    this.withdrawConfirmed.emit({
      amount,
      description: description?.trim() || undefined,
    });
  }

  onClose(): void {
    this.localError.set(null);
    this.closed.emit();
  }
}
