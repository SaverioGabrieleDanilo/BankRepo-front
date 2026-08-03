import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';
import { BankAccount } from '../../../../core/bank-account/models/bank-account.model';

@Component({
  selector: 'app-account-selector-modal',
  standalone: true,
  templateUrl: './account-selector-modal.component.html',
  styleUrls: ['./account-selector-modal.component.scss']
})
export class AccountSelectorModal {
  accounts = input.required<BankAccount[]>();
  selectedAccountId = input<number | null>(null);
  isOpen = input<boolean>(false);

  closed = output<void>();
  accountSelected = output<BankAccount>();

  private dialogRef = viewChild<ElementRef<HTMLElement>>('selectorDialog');
  private previouslyFocusedEl: HTMLElement | null = null;

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.previouslyFocusedEl = document.activeElement as HTMLElement;
        queueMicrotask(() => this.dialogRef()?.nativeElement.focus());
      } else if (this.previouslyFocusedEl) {
        this.previouslyFocusedEl.focus();
        this.previouslyFocusedEl = null;
      }
    });
  }

  close(): void {
    this.closed.emit();
  }

  select(acc: BankAccount): void {
    this.accountSelected.emit(acc);
  }
}
