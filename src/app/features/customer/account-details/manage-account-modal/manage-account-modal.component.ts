import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BankAccount } from '../../../../core/bank-account/models/bank-account.model';

@Component({
  selector: 'app-manage-account-modal',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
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

  private dialogRef = viewChild<ElementRef<HTMLElement>>('manageDialog');
  private previouslyFocusedEl: HTMLElement | null = null;

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.closeTargetIban.set('');
        this.previouslyFocusedEl = document.activeElement as HTMLElement;
        queueMicrotask(() => this.dialogRef()?.nativeElement.focus());
      } else if (this.previouslyFocusedEl) {
        this.previouslyFocusedEl.focus();
        this.previouslyFocusedEl = null;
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
