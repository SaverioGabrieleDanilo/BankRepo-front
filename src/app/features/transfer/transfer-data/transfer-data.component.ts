import { Component, signal, computed, inject } from '@angular/core'; // <-- Aggiunto inject
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router'; // <-- Aggiunto Router
import { TransferStateService, TransferData } from '../services/transfer-state.service'; // <-- Aggiunto Service

@Component({
  selector: 'app-transfer-data',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transfer-data.component.html',
  styleUrls: ['./transfer-data.component.scss']
})
export class TransferDataPage {
  // --- INIEZIONE DIPENDENZE ---
  private transferState = inject(TransferStateService);
  private router = inject(Router);

  // --- STATO DEL FORM ---
  sourceAccount = signal<string>('Nexus Current Account');
  isInternalTransfer = signal<boolean>(false);
  recipientName = signal<string>('');
  recipientIban = signal<string>('');
  amount = signal<number | null>(null);
  reason = signal<string>('');
  
  showAdvanced = signal<boolean>(false);

  // --- STATO MODALE E DATI MOCK ---
  isModalOpen = signal<boolean>(false);

  internalAccounts = [
    { name: 'Nexus Savings', iban: 'IT00 X 0000 00000 8812' },
    { name: 'Nexus Family Joint', iban: 'IT00 X 0000 00000 4599' }
  ];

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

  modalList = computed(() => {
    return this.isInternalTransfer() ? this.internalAccounts : this.externalContacts;
  });

  // --- LOGICA DEL COMPONENTE ---
  onInternalTransferChange(checked: boolean) {
    this.isInternalTransfer.set(checked);
    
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

  // --- AZIONE PRINCIPALE MODIFICATA ---
  proceedToSummary() {
    // 1. Prepara i dati rispettando l'interfaccia TransferData
    const payload: TransferData = {
      source: this.sourceAccount(),
      isInternalTransfer: this.isInternalTransfer(),
      recipientName: this.recipientName(),
      recipientIban: this.recipientIban(),
      amount: this.amount(),
      reason: this.reason()
    };
    
    console.log('Navigating to summary with:', payload);

    // 2. Salva nello stato condiviso
    this.transferState.setTransferData(payload);

    // 3. Naviga alla pagina di riepilogo
    this.router.navigate(['/transfer/summary']);
  }
}