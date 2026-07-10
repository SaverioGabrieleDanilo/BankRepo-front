import { Component, model, input, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Un'interfaccia di appoggio per tipizzare i contatti
export interface Contact {
  name: string;
  iban: string;
}

@Component({
  selector: 'app-recipient-selector',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './recipient-selector.component.html',
  styleUrls: ['./recipient-selector.component.scss'] // Sposta qui gli stili relativi
})
export class RecipientSelector {
  // --- TWO-WAY BINDING CON IL PADRE ---
  // Utilizzando model(), se modifichiamo questi valori qui dentro, 
  // si aggiorneranno automaticamente anche nel componente padre.
  isInternal = model<boolean>(false);
  recipientName = model<string>('');
  recipientIban = model<string>('');
  reason = model<string>('');

  // --- DATI RICEVUTI DAL PADRE ---
  internalAccounts = input<Contact[]>([]);
  externalContacts = input<Contact[]>([]);

  // --- STATO LOCALE (solo per la UI di questo componente) ---
  isModalOpen = signal<boolean>(false);

  // Deriviamo la lista da mostrare in base al tipo di trasferimento
  modalList = computed(() => {
    return this.isInternal() ? this.internalAccounts() : this.externalContacts();
  });

  // --- LOGICA LOCALE ---
  onInternalTransferChange(checked: boolean) {
    this.isInternal.set(checked); // Aggiorna il padre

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
    // Sincronizza i dati selezionati con i model()
    this.recipientName.set(name);
    this.recipientIban.set(iban);
    this.closeAccountModal();
  }
}