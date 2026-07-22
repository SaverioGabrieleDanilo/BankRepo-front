import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TransferStateService, TransferData, Conto } from '../services/transfer-state.service';

// --- IMPORT DEI SOTTO-COMPONENTI E INTERFACCE ---
import { RecipientSelector, Contact } from './recipient-selector/recipient-selector.component';
import { AmountInputComponent } from './amount-input/amount-input.component';
import { AdvancedOptionsComponent } from './advanced-options/advanced-options.component';

@Component({
  selector: 'app-transfer-data',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RecipientSelector,
    AmountInputComponent,
    AdvancedOptionsComponent
  ],
  templateUrl: './transfer-data.component.html',
  styleUrls: ['./transfer-data.component.scss'],
})
export class TransferDataPage implements OnInit {
  private transferStateService = inject(TransferStateService);
  private router = inject(Router);

  // --- STATO CONTI ---
  accounts = signal<Conto[]>([]);
  account = signal<Conto | null>(null); // Il conto attualmente selezionato
  isLoading = signal<boolean>(true);
  isSelectorOpen = signal<boolean>(false);

  // --- STATO DEL FORM ---
  isInternalTransfer = signal<boolean>(false);
  recipientName = signal<string>('');
  recipientIban = signal<string>('');
  amount = signal<number | null>(null);
  reason = signal<string>('');

  // Conti interni disponibili come destinazione di un giroconto: tutti i
  // conti dell'utente tranne quello di addebito selezionato.
  internalAccounts = computed<Contact[]>(() =>
    this.accounts()
      .filter((acc) => acc.id !== this.account()?.id)
      .map((acc) => ({ name: acc.tipoConto, iban: acc.iban }))
  );

  // Nessuna rubrica contatti esterni esiste sul backend: l'IBAN esterno va
  // inserito manualmente (il campo di input lo supporta gia').
  externalContacts = signal<Contact[]>([]);

  // --- VALIDAZIONE ---
  isFormValid = computed(() => {
    const name = this.recipientName().trim();
    const iban = this.recipientIban().replace(/\s/g, '').toUpperCase();
    const currentAmount = this.amount();
    const activeAccount = this.account();

    const isNameValid = name.length >= 2;
    const isIbanValid = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban);
    const maxBalance = activeAccount ? activeAccount.saldoDisponibile : 0;
    const isAmountValid = currentAmount !== null && currentAmount > 0 && currentAmount <= maxBalance;

    return !!activeAccount && isNameValid && isIbanValid && isAmountValid;
  });

  // Selezione rapida di un destinatario recente dalla sidebar desktop
  fillRecipient(contact: Contact): void {
    if (this.isInternalTransfer()) return;
    this.recipientName.set(contact.name);
    this.recipientIban.set(contact.iban);
  }

  // Maschera l'IBAN mostrando solo le ultime 4 cifre (sidebar desktop)
  maskIban(iban: string): string {
    const clean = (iban || '').replace(/\s+/g, '');
    return '**** ' + clean.slice(-4);
  }

  isAccountSelectedAsDestination(acc: Conto): boolean {
    const destIban = this.recipientIban()?.replace(/\s+/g, '').toUpperCase();
    if (!this.isInternalTransfer() || !destIban) return false;

    const currentAccIban = acc.iban?.replace(/\s+/g, '').toUpperCase();
    return currentAccIban === destIban;
  }

  ngOnInit() {
    this.loadTransferData();
  }

  loadTransferData(): void {
    this.isLoading.set(true);
    this.transferStateService.getUserAccounts().subscribe({
      next: (conti) => {
        this.accounts.set(conti);

        const datiSalvati = this.transferStateService.transferData();
        if (datiSalvati) {
          // Cerchiamo il conto salvato per IBAN (piu' affidabile dell'id), fallback sul primo disponibile.
          const matchingAccount = conti.find((c) => datiSalvati.sourceIban && c.iban === datiSalvati.sourceIban)
            ?? conti[0] ?? null;
          if (matchingAccount) this.selectAccount(matchingAccount);

          this.isInternalTransfer.set(datiSalvati.isInternalTransfer);
          this.recipientName.set(datiSalvati.recipientName);
          this.recipientIban.set(datiSalvati.recipientIban);
          this.amount.set(datiSalvati.amount);
          this.reason.set(datiSalvati.reason);
        } else if (conti.length > 0) {
          this.selectAccount(conti[0]);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  selectAccount(acc: Conto): void {
    this.account.set(acc);
    this.isSelectorOpen.set(false);
  }

  proceedToSummary() {
    const source = this.account();
    if (!source) return;

    const payload: TransferData = {
      sourceAccountId: source.id,
      sourceIban: source.iban,
      sourceLabel: source.tipoConto,
      sourceBalance: source.saldoDisponibile,
      isInternalTransfer: this.isInternalTransfer(),
      recipientName: this.recipientName(),
      recipientIban: this.recipientIban(),
      amount: this.amount(),
      reason: this.reason(),
    };

    this.transferStateService.setTransferData(payload);
    this.router.navigate(['/transfer/summary']);
  }
}
