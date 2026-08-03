import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-new-account-modal',
  standalone: true,
  templateUrl: './new-account-modal.component.html',
  styleUrls: ['./new-account-modal.component.scss']
})
export class NewAccountModal {
  isOpen = input<boolean>(false);
  isLoading = input<boolean>(false);
  error = input<string | null>(null);

  closed = output<void>();
  confirmed = output<string>();

  private dialogRef = viewChild<ElementRef<HTMLElement>>('newAccountDialog');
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

  confirm(value: string): void {
    this.confirmed.emit(value);
  }
}
