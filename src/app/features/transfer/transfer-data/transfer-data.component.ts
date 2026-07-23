import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TransferStateService, TransferData, Conto } from '../services/transfer-state.service';

// --- IMPORT DEI SOTTO-COMPONENTI E INTERFACCE ---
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
    RecipientSelector,
    AmountInputComponent,
    AdvancedOptionsComponent,
    TransferSkeleton,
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
    const iban = this.recipientIban(); // La pulizia degli spazi la facciamo nel validatore
    const currentAmount = this.amount();
    const activeAccount = this.account();

    const isNameValid = name.length >= 2;
    // Chiamiamo il nostro nuovo metodo di validazione completa
    const isIbanValid = this.validateItalianIban(iban); 
    const maxBalance = activeAccount ? activeAccount.saldoDisponibile : 0;
    const isAmountValid = currentAmount !== null && currentAmount > 0 && currentAmount <= maxBalance;

    return !!activeAccount && isNameValid && isIbanValid && isAmountValid;
  });

  /**
   * Valida sia la sintassi dell'IBAN italiano sia l'algoritmo Modulo 97.
   */
  private validateItalianIban(iban: string): boolean {
    if (!iban) return false;

    // Rimuoviamo spazi e portiamo in maiuscolo
    const cleanIban = iban.replace(/\s/g, '').toUpperCase();

    // 1. Controllo Regex Sintattico (IT + 2 cifre + 1 lett. + 10 cifre + 12 alfanum.)
    const regex = /^IT\d{2}[A-Z]\d{10}[A-Z0-9]{12}$/;
    if (!regex.test(cleanIban)) {
      return false;
    }

    // 2. Controllo Algoritmo Modulo 97
    // Spostiamo i primi 4 caratteri in fondo
    const rearranged = cleanIban.substring(4) + cleanIban.substring(0, 4);
    let numericString = '';

    // Convertiamo le lettere in numeri (A=10, B=11...)
    for (let i = 0; i < rearranged.length; i++) {
      const char = rearranged.charAt(i);
      if (char >= '0' && char <= '9') {
        numericString += char;
      } else {
        // charCodeAt(0) di 'A' è 65. Quindi: (codice_carattere - 65) + 10
        numericString += (char.charCodeAt(0) - 65 + 10).toString();
      }
    }

    try {
      // Usiamo BigInt perché la stringa numerica può superare i 30 caratteri
      const ibanNumber = BigInt(numericString);
      // Se il resto diviso 97 è 1, l'IBAN è valido
      return ibanNumber % 97n === 1n;
    } catch (e) {
      // Se fallisce la conversione in BigInt per caratteri imprevisti
      return false;
    }
  }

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
