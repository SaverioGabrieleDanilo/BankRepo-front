import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TransferStateService } from '../services/transfer-state.service';

@Component({
  selector: 'app-transfer-summary',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe], 
  templateUrl: './transfer-summary.component.html',
  styleUrls: ['./transfer-summary.component.scss']
})
export class TransferSummaryPage {
  // --- INJECTIONS ---
  private transferState = inject(TransferStateService);
  private router = inject(Router);
  private http = inject(HttpClient);

  // --- STATE ---
  transferData = this.transferState.transferData;
  isProcessing = signal<boolean>(false);
  errorMessage = signal<string | null>(null); // Gestione degli errori a schermo
  
  executionDate = new Date();

  // Saldo previsto dopo l'esecuzione del bonifico (card "Post-Transfer Outlook" desktop)
  projectedBalance = computed(() => {
    const data = this.transferData();
    if (!data) return 0;
    return (data.sourceBalance ?? 0) - (data.amount ?? 0);
  });

  // --- ACTIONS ---
  goBack() {
    this.router.navigate(['/transfer/data']);
  }

  confirmTransfer() {
    const data = this.transferData();
    if (!data) return;

    this.isProcessing.set(true);
    this.errorMessage.set(null); 

    // Prendiamo l'IBAN sorgente direttamente dallo stato esistente!
    const payload = {
      sourceIban: data.sourceIban, // <-- Disponibile subito senza chiamate extra!
      targetIban: data.recipientIban,
      amount: data.amount,
      description: data.reason
    };

    // Bivio endpoint
    const url = data.isInternalTransfer 
      ? 'http://localhost:8080/api/transactions/giroconto'
      : 'http://localhost:8080/api/transactions/transfer';

    this.http.post(url, payload).subscribe({
      next: (response) => {
        console.log('Transazione eseguita con successo:', response);
        this.isProcessing.set(false);
        this.router.navigate(['/transfer/success']);
      },
      error: (err) => {
        console.error('Errore durante l\'invio:', err);
        this.isProcessing.set(false);
        const msg = err.error?.message || 'Si è verificato un errore durante l\'elaborazione del bonifico.';
        this.errorMessage.set(msg);
      }
    });
  }
}