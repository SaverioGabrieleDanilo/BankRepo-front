import { Component, input, output } from '@angular/core';
import { BottomSheet } from '../bottom-sheet/bottom-sheet.component';

@Component({
  selector: 'app-new-account-modal',
  standalone: true,
  imports: [BottomSheet],
  templateUrl: './new-account-modal.component.html',
  styleUrls: ['./new-account-modal.component.scss']
})
export class NewAccountModal {
  isOpen = input<boolean>(false);
  isLoading = input<boolean>(false);
  error = input<string | null>(null);

  closed = output<void>();
  confirmed = output<string>();

  close(): void {
    this.closed.emit();
  }

  confirm(value: string): void {
    this.confirmed.emit(value);
  }
}
