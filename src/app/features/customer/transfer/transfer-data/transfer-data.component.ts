import { Component, ElementRef, signal, inject, OnInit, computed, effect, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { TransactionService } from '../../../../core/transaction/services/transaction.service';
import { TransferFormData } from '../../../../core/transaction/models/transaction.model';
import { ContactService } from '../../../../core/contact/services/contact.service';
import { BankAccountService } from '../../../../core/bank-account/services/bank-account.service';
import { BankAccount } from '../../../../core/bank-account/models/bank-account.model';
import { validateItalianIban, maskIban as maskIbanUtil } from '../../../../shared/utils';

// --- SUB-COMPONENT AND INTERFACE IMPORTS ---
import { RecipientSelector, Contact } from './recipient-selector/recipient-selector.component';
import { AmountInputComponent } from './amount-input/amount-input.component';
import { AdvancedOptionsComponent } from './advanced-options/advanced-options.component';
import { TransferSkeleton } from '../transfer-skeleton/transfer-skeleton.component';

@Component({
  selector: 'app-transfer-data',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RecipientSelector,
    AmountInputComponent,
    AdvancedOptionsComponent,
    TransferSkeleton,
    TranslatePipe,
  ],
  templateUrl: './transfer-data.component.html',
  styleUrls: ['./transfer-data.component.scss'],
})
export class TransferDataPage implements OnInit {
  private transactionService = inject(TransactionService);
  private contactService = inject(ContactService);
  private bankAccountService = inject(BankAccountService);
  private router = inject(Router);

  // --- ACCOUNT STATE ---
  accounts = signal<BankAccount[]>([]);
  account = signal<BankAccount | null>(null); // The currently selected account
  isLoading = signal<boolean>(true);
  isSelectorOpen = signal<boolean>(false);

  // --- FORM STATE ---
  isInternalTransfer = signal<boolean>(false);
  recipientName = signal<string>('');
  recipientIban = signal<string>('');
  amount = signal<number | null>(null);
  reason = signal<string>('');

  // Internal accounts available as the destination of an internal transfer: all of the
  // user's accounts except the selected debit account.
  internalAccounts = computed<Contact[]>(() =>
    this.accounts()
      .filter((acc) => acc.id !== this.account()?.id)
      .map((acc) => ({ name: acc.bankAccountType, iban: acc.iban }))
  );

  // User's beneficiary address book (see /customer/contacts), used as
  // quick suggestions for external transfers.
  externalContacts = signal<Contact[]>([]);

  // --- VALIDATION ---
  // isFormValid = computed(() => {
  //   const name = this.recipientName().trim();
  //   const iban = this.recipientIban().replace(/\s/g, '').toUpperCase();
  //   const currentAmount = this.amount();
  //   const activeAccount = this.account();

  //   const isNameValid = name.length >= 2;
  //   const isIbanValid = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban);
  //   const maxBalance = activeAccount ? activeAccount.saldoDisponibile : 0;
  //   const isAmountValid = currentAmount !== null && currentAmount > 0 && currentAmount <= maxBalance;

  //   return !!activeAccount && isNameValid && isIbanValid && isAmountValid;
  // });
  isFormValid = computed(() => {
    const name = this.recipientName().trim();
    const iban = this.recipientIban(); // Whitespace is stripped inside the validator
    const currentAmount = this.amount();
    const activeAccount = this.account();

    const isNameValid = name.length >= 2;
    const isIbanValid = validateItalianIban(iban);
    const maxBalance = activeAccount ? activeAccount.balance : 0;
    const isAmountValid = currentAmount !== null && currentAmount > 0 && currentAmount <= maxBalance;

    return !!activeAccount && isNameValid && isIbanValid && isAmountValid;
  });

  private sourceAccountDialogRef = viewChild<ElementRef<HTMLElement>>('sourceAccountDialog');
  private previouslyFocusedEl: HTMLElement | null = null;

  // Basic focus management for the source-account dialog: remember what had
  // focus before it opened and restore it on close, since the dialog isn't a
  // native <dialog> element and won't do this automatically.
  constructor() {
    effect(() => {
      if (this.isSelectorOpen()) {
        this.previouslyFocusedEl = document.activeElement as HTMLElement;
        queueMicrotask(() => this.sourceAccountDialogRef()?.nativeElement.focus());
      } else if (this.previouslyFocusedEl) {
        this.previouslyFocusedEl.focus();
        this.previouslyFocusedEl = null;
      }
    });
  }

  fillRecipient(contact: Contact): void {
    if (this.isInternalTransfer()) return;
    this.recipientName.set(contact.name);
    this.recipientIban.set(contact.iban);
  }

  maskIban(iban: string): string {
    return maskIbanUtil(iban);
  }

  isAccountSelectedAsDestination(acc: BankAccount): boolean {
    const destIban = this.recipientIban()?.replace(/\s+/g, '').toUpperCase();
    if (!this.isInternalTransfer() || !destIban) return false;

    const currentAccIban = acc.iban?.replace(/\s+/g, '').toUpperCase();
    return currentAccIban === destIban;
  }

  ngOnInit() {
    this.loadTransferData();
    this.loadContacts();
  }

  private loadContacts(): void {
    this.contactService.getContacts().subscribe({
      next: (contacts) => {
        this.externalContacts.set(contacts.map((c) => ({ name: `${c.name} ${c.surname}`, iban: c.iban })));
      },
      error: () => this.externalContacts.set([]),
    });
  }

  loadTransferData(): void {
    this.isLoading.set(true);
    this.bankAccountService.getUserAccountsReal().subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);

        const savedData = this.transactionService.transferData();
        if (savedData) {
          const matchingAccount = accounts.find((a) => savedData.sourceIban && a.iban === savedData.sourceIban)
            ?? accounts[0] ?? null;
          if (matchingAccount) this.selectAccount(matchingAccount);

          this.isInternalTransfer.set(savedData.isInternalTransfer);
          this.recipientName.set(savedData.recipientName);
          this.recipientIban.set(savedData.recipientIban);
          this.amount.set(savedData.amount);
          this.reason.set(savedData.reason);
        } else if (accounts.length > 0) {
          this.selectAccount(accounts[0]);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  selectAccount(acc: BankAccount): void {
    this.account.set(acc);
    this.isSelectorOpen.set(false);
  }

  proceedToSummary() {
    const source = this.account();
    if (!source) return;

    const payload: TransferFormData = {
      sourceAccountId: source.id,
      sourceIban: source.iban,
      sourceLabel: source.bankAccountType,
      sourceBalance: source.balance,
      isInternalTransfer: this.isInternalTransfer(),
      recipientName: this.recipientName(),
      recipientIban: this.recipientIban(),
      amount: this.amount(),
      reason: this.reason(),
    };

    this.transactionService.setTransferData(payload);
    this.router.navigate(['/transfer/summary']);
  }
}
