import { Component, input, output } from '@angular/core';
import { BankAccount } from '../../../../core/bank-account/models/bank-account.model';
import { BottomSheet } from '../bottom-sheet/bottom-sheet.component';

@Component({
  selector: 'app-account-selector-modal',
  standalone: true,
  imports: [BottomSheet],
  templateUrl: './account-selector-modal.component.html',
  styleUrls: ['./account-selector-modal.component.scss']
})
export class AccountSelectorModal {
  accounts = input.required<BankAccount[]>();
  selectedAccountId = input<number | null>(null);
  isOpen = input<boolean>(false);

  closed = output<void>();
  accountSelected = output<BankAccount>();

  close(): void {
    this.closed.emit();
  }

  select(acc: BankAccount): void {
    this.accountSelected.emit(acc);
  }
}
