import { Component, signal, computed, inject, OnInit } from '@angular/core'; // <-- Aggiunto inject
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router'; // <-- Aggiunto Router
import { TransferStateService, TransferData } from '../services/transfer-state.service'; // <-- Aggiunto Service

@Component({
  selector: 'app-transfer-data',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transfer-data.component.html',
  styleUrls: ['./transfer-data.component.scss'],
})
export class TransferDataPage implements OnInit {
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

  amountDisplay = signal<string>('');

  showAdvanced = signal<boolean>(false);

  // --- STATO MODALE E DATI MOCK ---
  isModalOpen = signal<boolean>(false);

  internalAccounts = [
    { name: 'Nexus Savings', iban: 'IT00 X 0000 00000 8812' },
    { name: 'Nexus Family Joint', iban: 'IT00 X 0000 00000 4599' },
  ];

  externalContacts = [
    { name: 'Mario Rossi', iban: 'IT12 A 1234 56789 000000000000' },
    { name: 'Luigi Verdi', iban: 'IT98 B 9876 54321 111111111111' },
    { name: 'Acme Corp', iban: 'DE89 3704 0044 0532 0130 00' },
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
    this.showAdvanced.update((current) => !current);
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

  // --- RECUPERO DATI PRECEDENTI ---
  ngOnInit() {
    // 3. Leggiamo lo stato attuale salvato nel service
    const datiSalvati = this.transferState.transferData();

    // 4. Se ci sono dati (l'utente è tornato indietro dal riepilogo), li rimettiamo nei signal
    if (datiSalvati) {
      this.sourceAccount.set(datiSalvati.source);
      this.isInternalTransfer.set(datiSalvati.isInternalTransfer);
      this.recipientName.set(datiSalvati.recipientName);
      this.recipientIban.set(datiSalvati.recipientIban);
      this.amount.set(datiSalvati.amount);
      this.reason.set(datiSalvati.reason);

      if (datiSalvati.amount !== null) {
        // Converte es: 150.5 in "150,50"
        this.amountDisplay.set(
          datiSalvati.amount.toLocaleString('it-IT', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
        );
      }
    }
  }

  // --- GESTIONE IMPORTO LIVE ---

  onAmountInput(event: Event) {
    const inputElement = event.target as HTMLInputElement;
    let rawValue = inputElement.value;

    // 1. SOSTITUZIONE LIVE: Trasforma subito eventuali punti in virgole
    rawValue = rawValue.replace(/\./g, ',');

    // 2. PULIZIA: Rimuove lettere e qualsiasi altro carattere che non sia numero o virgola
    rawValue = rawValue.replace(/[^0-9,]/g, '');

    // 3. CONTROLLO VIRGOLE MULTIPLE: Evita che l'utente scriva "15,5,3"
    const parts = rawValue.split(',');
    if (parts.length > 2) {
      rawValue = parts[0] + ',' + parts.slice(1).join('');
    }

    // 4. LIMITE DECIMALI: Blocca la digitazione dopo la seconda cifra decimale
    if (parts.length === 2 && parts[1].length > 2) {
      rawValue = parts[0] + ',' + parts[1].substring(0, 2);
    }

    // Aggiorniamo istantaneamente il campo input visivo a schermo (mostra la virgola live)
    inputElement.value = rawValue;
    this.amountDisplay.set(rawValue);

    // 5. SALVATAGGIO NUMERICO: Convertiamo la stringa "150,50" nel numero reale 150.5
    // per poterlo usare nei calcoli e passarlo all'API backend
    const parseableValue = rawValue.replace(',', '.');
    const numericValue = parseFloat(parseableValue);

    if (!isNaN(numericValue)) {
      this.amount.set(numericValue);
    } else {
      this.amount.set(null);
    }
  }

  formatAmountOnBlur() {
    const currentAmount = this.amount();

    if (currentAmount !== null) {
      // 6. FORMATTAZIONE INTERI: Quando l'utente esce dal campo, forziamo i 2 decimali.
      // Se ha digitato "150", toLocaleString con it-IT lo trasforma in "150,00".
      // Se ha digitato "150,5", lo trasforma in "150,50".

      // NOTA: disabilitiamo i separatori delle migliaia (useGrouping: false) durante
      // l'inserimento per evitare che cliccandoci sopra di nuovo il campo si "spacchi"
      const formatted = currentAmount.toLocaleString('it-IT', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        useGrouping: false,
      });

      this.amountDisplay.set(formatted);
    }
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
      reason: this.reason(),
    };

    console.log('Navigating to summary with:', payload);

    // 2. Salva nello stato condiviso
    this.transferState.setTransferData(payload);

    // 3. Naviga alla pagina di riepilogo
    this.router.navigate(['/transfer/summary']);
  }
}
