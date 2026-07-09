import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-transfer-data',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transfer-data.component.html',
  styleUrls: ['./transfer-data.component.scss']
})

export class TransferDataPage {
  // --- STATO DEL FORM ---
  source = signal<string>('Nexus Current Account');
  isGiroconto = signal<boolean>(false);
  recipientName = signal<string>('');
  recipientIban = signal<string>('');
  amount = signal<number | null>(null);
  reason = signal<string>('');
  
  showAdvanced = signal<boolean>(false);

  // --- STATO MODALE E DATI MOCK ---
  isModalOpen = signal<boolean>(false);

  // Lista fittizia per il Giroconto
  internalAccounts = [
    { name: 'Nexus Savings', iban: 'IT00 X 0000 00000 8812' },
    { name: 'Nexus Family Joint', iban: 'IT00 X 0000 00000 4599' }
  ];

  // Lista fittizia per i Bonifici
  externalContacts = [
    { name: 'Mario Rossi', iban: 'IT12 A 1234 56789 000000000000' },
    { name: 'Luigi Verdi', iban: 'IT98 B 9876 54321 111111111111' },
    { name: 'Acme Corp', iban: 'DE89 3704 0044 0532 0130 00' }
  ];

  // --- DERIVAZIONI ---
  limitExceeded = computed(() => {
    const currentAmount = this.amount();
    return currentAmount !== null && currentAmount > 5000;
  });

  // Lista dinamica da mostrare nella modale
  modalList = computed(() => {
    return this.isGiroconto() ? this.internalAccounts : this.externalContacts;
  });

  // --- LOGICA DEL COMPONENTE ---
  onGirocontoChange(checked: boolean) {
    this.isGiroconto.set(checked);
    
    if (checked) {
      this.recipientName.set('Self-Transfer');
      this.recipientIban.set(''); 
      this.reason.set('Internal transfer');
    } else {
      this.recipientName.set('');
      this.recipientIban.set('');
      this.reason.set('');
    }
  }

  toggleAdvanced() {
    this.showAdvanced.update(current => !current);
  }

  // --- GESTIONE MODALE ---
  openAccountModal() {
    this.isModalOpen.set(true);
  }

  closeAccountModal() {
    this.isModalOpen.set(false);
  }

  selectAccount(name: string, iban: string) {
    this.recipientName.set(name);
    this.recipientIban.set(iban);
    this.closeAccountModal();
  }

  // --- AZIONE PRINCIPALE ---
  proceedToSummary() {
    const payload = {
      source: this.source(),
      isGiroconto: this.isGiroconto(),
      recipientName: this.recipientName(),
      recipientIban: this.recipientIban(),
      amount: this.amount(),
      reason: this.reason()
    };
    console.log('Procedo al riepilogo con:', payload);
  }
}