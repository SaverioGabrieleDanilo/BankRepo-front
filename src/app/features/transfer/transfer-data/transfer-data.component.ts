import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule, CurrencyPipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TransferStateService, TransferData } from '../services/transfer-state.service';
import { AccountDetailsService, Conto } from '../../account-details/services/account_details.service';

// --- IMPORT DEI SOTTO-COMPONENTI ---
import { RecipientSelector, Contact } from './recipient-selector/recipient-selector.component'
import { AmountInputComponent } from './amount-input/amount-input.component';
import { AdvancedOptionsComponent } from './advanced-options/advanced-options.component';

@Component({
  selector: 'app-transfer-data',
  standalone: true,
  imports: [
    CommonModule,
    CurrencyPipe,
    SlicePipe,
    FormsModule,
    RecipientSelector,
    AmountInputComponent,
    AdvancedOptionsComponent
  ],
  templateUrl: './transfer-data.component.html',
  styleUrls: ['./transfer-data.component.scss'],
})
export class TransferDataPage implements OnInit {
  // --- INIEZIONE DIPENDENZE ---
  private transferState = inject(TransferStateService);
  private accountService = inject(AccountDetailsService);
  private router = inject(Router);

  // --- CONTI REALI DELL'UTENTE ---
  myAccounts = signal<Conto[]>([]);
  isLoadingAccounts = signal<boolean>(true);

  // --- STATO DEL FORM (Sincronizzato con i figli tramite model()) ---
  sourceAccount = signal<Conto | null>(null);
  isInternalTransfer = signal<boolean>(false);
  recipientName = signal<string>('');
  recipientIban = signal<string>('');
  amount = signal<number | null>(null);
  reason = signal<string>('');

  // Conti interni disponibili come destinazione di un giroconto: tutti i
  // conti dell'utente tranne quello di addebito selezionato.
  internalAccounts = computed<Contact[]>(() =>
    this.myAccounts()
      .filter((acc) => acc.id !== this.sourceAccount()?.id)
      .map((acc) => ({ name: acc.tipoConto, iban: acc.iban }))
  );

  // Nessuna rubrica contatti esterni esiste sul backend: l'IBAN esterno va
  // inserito manualmente (il campo di input lo supporta gia').
  externalContacts: Contact[] = [];

  // --- DERIVAZIONI VALIDAZIONE ---
  isFormValid = computed(() => {
    const name = this.recipientName().trim();
    const iban = this.recipientIban().replace(/\s/g, '').toUpperCase();
    const amountValue = this.amount();
    const source = this.sourceAccount();

    const isNameValid = name.length >= 2;
    const isIbanValid = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban);
    const isAmountValid = amountValue !== null && amountValue > 0 && amountValue <= 5000;

    return !!source && isNameValid && isIbanValid && isAmountValid;
  });

  ngOnInit() {
    this.accountService.getUserAccounts().subscribe({
      next: (accounts) => {
        this.myAccounts.set(accounts);
        this.isLoadingAccounts.set(false);

        const datiSalvati = this.transferState.transferData();
        if (datiSalvati) {
          const acc = accounts.find((a) => a.id === datiSalvati.sourceAccountId) ?? accounts[0] ?? null;
          this.sourceAccount.set(acc);
          this.isInternalTransfer.set(datiSalvati.isInternalTransfer);
          this.recipientName.set(datiSalvati.recipientName);
          this.recipientIban.set(datiSalvati.recipientIban);
          this.amount.set(datiSalvati.amount);
          this.reason.set(datiSalvati.reason);
        } else if (accounts.length > 0) {
          this.sourceAccount.set(accounts[0]);
        }
      },
      error: () => this.isLoadingAccounts.set(false),
    });
  }

  // --- AZIONE PRINCIPALE ---
  proceedToSummary() {
    const source = this.sourceAccount();
    if (!source) return;

    const payload: TransferData = {
      sourceAccountId: source.id,
      sourceIban: source.iban,
      sourceLabel: source.tipoConto,
      isInternalTransfer: this.isInternalTransfer(),
      recipientName: this.recipientName(),
      recipientIban: this.recipientIban(),
      amount: this.amount(),
      reason: this.reason(),
    };

    this.transferState.setTransferData(payload);
    this.router.navigate(['/transfer/summary']);
  }
}
