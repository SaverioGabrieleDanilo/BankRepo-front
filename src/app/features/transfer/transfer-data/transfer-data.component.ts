import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TransferStateService, TransferData } from '../services/transfer-state.service';
import { Conto } from '../services/transfer-state.service';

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
  sourceAccount = signal<string>(''); 
  isInternalTransfer = signal<boolean>(false);
  recipientName = signal<string>('');
  recipientIban = signal<string>('');
  amount = signal<number | null>(null);
  reason = signal<string>('');

  // computed che mappa automaticamente i conti per la rubrica del giroconto
  internalAccounts = computed<Contact[]>(() => {
    return this.accounts().map(acc => ({
      name: acc.tipoConto,
      iban: acc.iban
    }));
  });

  externalContacts = signal<Contact[]>([
    { name: 'Mario Rossi', iban: 'IT12 A 1234 56789 000000000000' },
    { name: 'Luigi Verdi', iban: 'IT98 B 9876 54321 111111111111' },
    { name: 'Acme Corp', iban: 'DE89 3704 0044 0532 0130 00' },
  ]);

  // --- VALIDAZIONE ---
  isFormValid = computed(() => {
    const name = this.recipientName().trim();
    const iban = this.recipientIban().replace(/\s/g, '').toUpperCase();
    const currentAmount = this.amount();
    const activeAccount = this.account();

    const isNameValid = name.length >= 2;
    // const isIbanValid = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban); disattivato per test
    
    const maxBalance = activeAccount ? activeAccount.saldoDisponibile : 0;
    const isAmountValid = currentAmount !== null && currentAmount > 0 && currentAmount <= maxBalance;

    return isNameValid /* && isIbanValid*/ && isAmountValid;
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

    const datiSalvati = this.transferStateService.transferData();
    if (datiSalvati) {
      this.sourceAccount.set(datiSalvati.source);
      this.isInternalTransfer.set(datiSalvati.isInternalTransfer);
      this.recipientName.set(datiSalvati.recipientName);
      this.recipientIban.set(datiSalvati.recipientIban);
      this.amount.set(datiSalvati.amount);
      this.reason.set(datiSalvati.reason);
    }
  }

  loadTransferData(): void {
    this.isLoading.set(true);
    this.transferStateService.getUserAccounts().subscribe({
      next: (conti) => {
        this.accounts.set(conti);
        
        const datiSalvati = this.transferStateService.transferData();
        if (datiSalvati) {
          // MODIFICA: Cerchiamo prima per IBAN (più sicuro), poi per nome testuale come fallback
          const matchingAccount = conti.find(c => 
            (datiSalvati.sourceIban && c.iban === datiSalvati.sourceIban) || 
            (c.tipoConto === datiSalvati.source)
          );
          if (matchingAccount) {
            this.selectAccount(matchingAccount);
            this.isLoading.set(false);
            return;
          }
        }

        if (conti.length > 0) {
          this.selectAccount(conti[0]);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  selectAccount(acc: Conto): void {
    this.account.set(acc);
    this.sourceAccount.set(acc.tipoConto);
    this.isSelectorOpen.set(false);
    this.isLoading.set(false);
  }

  proceedToSummary() {
    const selectedAccount = this.account(); // Recuperiamo l'oggetto conto intero selezionato

    const payload: TransferData = {
      source: this.sourceAccount(),
      sourceIban: selectedAccount ? selectedAccount.iban : '', // <--- NUOVO: Passiamo l'IBAN reale!
      sourceBalance: selectedAccount ? selectedAccount.saldoDisponibile : 0,
      isInternalTransfer: this.isInternalTransfer(),
      recipientName: this.recipientName(),
      recipientIban: this.recipientIban(),
      amount: this.amount(),
      reason: this.reason(),
    };

    console.log('Navigating to summary with:', payload);
    this.transferStateService.setTransferData(payload);
    this.router.navigate(['/transfer/summary']);
  }
}