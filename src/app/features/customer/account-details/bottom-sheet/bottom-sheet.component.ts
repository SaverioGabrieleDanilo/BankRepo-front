import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-bottom-sheet',
  standalone: true,
  templateUrl: './bottom-sheet.component.html',
  styleUrls: ['./bottom-sheet.component.scss'],
})
export class BottomSheet {
  isOpen = input.required<boolean>();
  labelledBy = input<string | null>(null);

  closed = output<void>();

  private dialogRef = viewChild<ElementRef<HTMLElement>>('sheetDialog');
  private previouslyFocusedEl: HTMLElement | null = null;

  // Shared focus-trap building block used by every modal wrapping this component
  // (deposit, new-account, manage-account, account-selector): remembers what had
  // focus before opening and restores it on close, since this isn't a native
  // <dialog> element and won't do this automatically.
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
}
