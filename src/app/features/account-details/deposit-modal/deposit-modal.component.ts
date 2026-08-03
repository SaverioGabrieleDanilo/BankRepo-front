import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-deposit-modal',
  standalone: true,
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

  private dialogRef = viewChild<ElementRef<HTMLElement>>('depositDialog');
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

  confirm(amount: string, depositType: string, itemsCount: string, description: string): void {
    this.confirmed.emit({ amount, depositType, itemsCount, description });
  }
}
