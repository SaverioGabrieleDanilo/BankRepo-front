import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { TransferFormData } from '../../../core/transaction/models/transaction.model';
import { ContactService } from '../../../core/contact/services/contact.service';
import { BankAccountService } from '../../../core/bank-account/services/bank-account.service';
import { BankAccount } from '../../../core/bank-account/models/bank-account.model';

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
    // Call our new full validation method
    const isIbanValid = this.validateItalianIban(iban);
    const maxBalance = activeAccount ? activeAccount.balance : 0;
    const isAmountValid = currentAmount !== null && currentAmount > 0 && currentAmount <= maxBalance;

    return !!activeAccount && isNameValid && isIbanValid && isAmountValid;
  });

  /**
   * Validates both the Italian IBAN syntax and the Modulo 97 algorithm.
   */
  private validateItalianIban(iban: string): boolean {
    if (!iban) return false;

    // Strip whitespace and uppercase
    const cleanIban = iban.replace(/\s/g, '').toUpperCase();

    // 1. Syntax regex check (IT + 2 digits + 1 letter + 10 digits + 12 alphanumeric)
    const regex = /^IT\d{2}[A-Z]\d{10}[A-Z0-9]{12}$/;
    if (!regex.test(cleanIban)) {
      return false;
    }

    // 2. Modulo 97 algorithm check
    // Move the first 4 characters to the end
    const rearranged = cleanIban.substring(4) + cleanIban.substring(0, 4);
    let numericString = '';

    // Convert letters to numbers (A=10, B=11...)
    for (let i = 0; i < rearranged.length; i++) {
      const char = rearranged.charAt(i);
      if (char >= '0' && char <= '9') {
        numericString += char;
      } else {
        // charCodeAt(0) of 'A' is 65. So: (char_code - 65) + 10
        numericString += (char.charCodeAt(0) - 65 + 10).toString();
      }
    }

    try {
      // Use BigInt because the numeric string can exceed 30 characters
      const ibanNumber = BigInt(numericString);
      // If the remainder mod 97 is 1, the IBAN is valid
      return ibanNumber % 97n === 1n;
    } catch (e) {
      // If BigInt conversion fails on unexpected characters
      return false;
    }
  }

  // Quick selection of a recent recipient from the desktop sidebar
  fillRecipient(contact: Contact): void {
    if (this.isInternalTransfer()) return;
    this.recipientName.set(contact.name);
    this.recipientIban.set(contact.iban);
  }

  // Masks the IBAN showing only the last 4 digits (desktop sidebar)
  maskIban(iban: string): string {
    const clean = (iban || '').replace(/\s+/g, '');
    return '**** ' + clean.slice(-4);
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
      next: (conti) => {
        this.accounts.set(conti);

        const savedData = this.transactionService.transferData();
        if (savedData) {
          // Look up the saved account by IBAN (more reliable than id), fallback to the first available.
          const matchingAccount = conti.find((c) => savedData.sourceIban && c.iban === savedData.sourceIban)
            ?? conti[0] ?? null;
          if (matchingAccount) this.selectAccount(matchingAccount);

          this.isInternalTransfer.set(savedData.isInternalTransfer);
          this.recipientName.set(savedData.recipientName);
          this.recipientIban.set(savedData.recipientIban);
          this.amount.set(savedData.amount);
          this.reason.set(savedData.reason);
        } else if (conti.length > 0) {
          this.selectAccount(conti[0]);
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
