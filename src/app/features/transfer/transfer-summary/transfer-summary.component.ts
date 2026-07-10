import { Component, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { TransferStateService } from '../services/transfer-state.service';

@Component({
  selector: 'app-transfer-summary',
  standalone: true,
  // Importiamo DatePipe e CurrencyPipe per formattare dati e valuta nell'HTML
  imports: [CommonModule, CurrencyPipe, DatePipe], 
  templateUrl: './transfer-summary.component.html',
  styleUrls: ['./transfer-summary.component.scss']
})
export class TransferSummaryPage {
  // --- INJECTIONS ---
  private transferState = inject(TransferStateService);
  private router = inject(Router);

  // --- STATE ---
  transferData = this.transferState.transferData;
  isProcessing = signal<boolean>(false);
  
  // Impostiamo la data di oggi per il riepilogo
  executionDate = new Date(); 

  // --- ACTIONS ---
  goBack() {
    this.router.navigate(['/transfer/data']);
  }

  confirmTransfer() {
    // Se non ci sono dati, interrompiamo l'esecuzione
    if (!this.transferData()) return;

    // Attiviamo lo stato di caricamento (disabilita i bottoni e cambia l'icona)
    this.isProcessing.set(true);

    // Simulazione della chiamata API (es. 1.5 secondi)
    setTimeout(() => {
      this.isProcessing.set(false);
      this.router.navigate(['/transfer/success']);
    }, 1500);
  }
}