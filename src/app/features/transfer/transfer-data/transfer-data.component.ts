import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TransferStateService, TransferData } from '../services/transfer-state.service';

// --- IMPORT DEI SOTTO-COMPONENTI ---
import {RecipientSelector} from './recipient-selector/recipient-selector.component'
import { AmountInputComponent } from './amount-input/amount-input.component';
import { AdvancedOptionsComponent } from './advanced-options/advanced-options.component';

@Component({
  selector: 'app-transfer-data',
  standalone: true,
  // Aggiungiamo i componenti all'array degli imports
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
  // --- INIEZIONE DIPENDENZE ---
  private transferState = inject(TransferStateService);
  private router = inject(Router);

  // --- STATO DEL FORM (Sincronizzato con i figli tramite model()) ---
  sourceAccount = signal<string>('Nexus Current Account');
  isInternalTransfer = signal<boolean>(false);
  recipientName = signal<string>('');
  recipientIban = signal<string>('');
  amount = signal<number | null>(null);
  reason = signal<string>('');

  // --- DATI MOCK (Passati al figlio recipient-selector) ---
  internalAccounts = [
    { name: 'Nexus Savings', iban: 'IT00 X 0000 00000 8812' },
    { name: 'Nexus Family Joint', iban: 'IT00 X 0000 00000 4599' },
  ];

  externalContacts = [
    { name: 'Mario Rossi', iban: 'IT12 A 1234 56789 000000000000' },
    { name: 'Luigi Verdi', iban: 'IT98 B 9876 54321 111111111111' },
    { name: 'Acme Corp', iban: 'DE89 3704 0044 0532 0130 00' },
  ];

  // --- DERIVAZIONI VALIDAZIONE ---
  isFormValid = computed(() => {
    const name = this.recipientName().trim();
    const iban = this.recipientIban().replace(/\s/g, '').toUpperCase(); // Rimuove gli spazi per validarlo
    const amount = this.amount();

    // Regole di validazione:
    const isNameValid = name.length >= 2;
    // Regex per IBAN: 2 lettere (es. IT), 2 numeri, e poi dai 11 ai 30 caratteri alfanumerici
    const isIbanValid = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban);
    const isAmountValid = amount !== null && amount > 0 && amount <= 5000;

    return isNameValid && isIbanValid && isAmountValid;
  });

  // --- RECUPERO DATI PRECEDENTI ---
  ngOnInit() {
    const datiSalvati = this.transferState.transferData();

    // Se l'utente torna indietro dal riepilogo, rimettiamo i dati nei Signal
    // (I figli si aggiorneranno automaticamente grazie al two-way binding)
    if (datiSalvati) {
      this.sourceAccount.set(datiSalvati.source);
      this.isInternalTransfer.set(datiSalvati.isInternalTransfer);
      this.recipientName.set(datiSalvati.recipientName);
      this.recipientIban.set(datiSalvati.recipientIban);
      this.amount.set(datiSalvati.amount);
      this.reason.set(datiSalvati.reason);
    }
  }

  // --- AZIONE PRINCIPALE ---
  proceedToSummary() {
    const payload: TransferData = {
      source: this.sourceAccount(),
      isInternalTransfer: this.isInternalTransfer(),
      recipientName: this.recipientName(),
      recipientIban: this.recipientIban(),
      amount: this.amount(),
      reason: this.reason(),
    };

    console.log('Navigating to summary with:', payload);

    this.transferState.setTransferData(payload);
    this.router.navigate(['/transfer/summary']);
  }
}