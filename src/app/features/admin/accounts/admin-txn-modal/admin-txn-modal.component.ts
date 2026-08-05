import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, inject, Input, OnChanges, Output, SimpleChanges, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { BankAccountAdmin, DepositType } from '../../../../core/bank-account/models/bank-account-admin.model';
import { maskIban } from '../../../../shared/utils';

@Component({
  selector: 'app-admin-txn-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './admin-txn-modal.component.html',
  styleUrls: ['./admin-txn-modal.component.scss'],
})
export class AdminTxnModalComponent implements OnChanges {
  private translate = inject(TranslateService);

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

  @ViewChild('modalDialog') private dialogRef?: ElementRef<HTMLElement>;
  private previouslyFocusedEl: HTMLElement | null = null;

  localError = signal<string | null>(null);

  get displayError(): string | null {
    return this.localError() ?? this.error;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['mode']) return;
    if (this.mode !== null) {
      this.previouslyFocusedEl = document.activeElement as HTMLElement;
      queueMicrotask(() => this.dialogRef?.nativeElement.focus());
    } else if (this.previouslyFocusedEl) {
      this.previouslyFocusedEl.focus();
      this.previouslyFocusedEl = null;
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.mode !== null) this.onClose();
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
      this.localError.set(this.translate.instant('admin.accounts.errors.invalidAmount'));
      return;
    }

    const itemsCount = parseInt(itemsCountInput, 10);
    if (isNaN(itemsCount) || itemsCount < 1) {
      this.localError.set(this.translate.instant('admin.accounts.errors.invalidItemsCount'));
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
      this.localError.set(this.translate.instant('admin.accounts.errors.invalidAmount'));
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
