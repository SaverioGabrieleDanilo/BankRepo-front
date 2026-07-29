import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BankAccount } from '../../../core/bank-account/models/bank-account.model';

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

  closed = output<void>();
  closeConfirmed = output<void>();

  close(): void {
    this.closed.emit();
  }

  confirmClose(): void {
    this.closeConfirmed.emit();
  }
}
