import { Component, model, input, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface Contact {
  name: string;
  iban: string;
}

@Component({
  selector: 'app-recipient-selector',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './recipient-selector.component.html',
  styleUrls: ['./recipient-selector.component.scss']
})
export class RecipientSelector {
  // --- TWO-WAY BINDING CON IL PADRE ---
  isInternal = model<boolean>(false);
  recipientName = model<string>('');
  recipientIban = model<string>('');
  reason = model<string>('');

  // --- DATI RICEVUTI DAL PADRE ---
  internalAccounts = input<Contact[]>([]);
  externalContacts = input<Contact[]>([]);
  
  // 1. Nuovo input per intercettare l'IBAN selezionato come sorgente
  sourceAccountIban = input<string | undefined>('');

  // --- STATO LOCALE ---
  isModalOpen = signal<boolean>(false);

  // 2. Filtriamo la lista se isInternal è attivo, escludendo il conto sorgente
  modalList = computed(() => {
    if (this.isInternal()) {
      const activeSourceIban = this.sourceAccountIban();
      return this.internalAccounts().filter(acc => acc.iban !== activeSourceIban);
    }
    return this.externalContacts();
  });

  // --- LOGICA LOCALE ---
  onInternalTransferChange(checked: boolean) {
    this.isInternal.set(checked);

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
}