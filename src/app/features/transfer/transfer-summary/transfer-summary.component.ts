import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { TransferStateService } from '../services/transfer-state.service';
import { TransactionService } from '../../../core/services/transaction.service';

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
  private transactionService = inject(TransactionService);
  private router = inject(Router);

  // --- STATE ---
  transferData = this.transferState.transferData;
  isProcessing = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  // Impostiamo la data di oggi per il riepilogo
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
    if (!data || data.amount === null) return;

    this.isProcessing.set(true);
    this.errorMessage.set(null);

    const request = {
      sourceIban: data.sourceIban,
      targetIban: data.recipientIban,
      amount: data.amount,
      description: data.reason || undefined,
    };

    const call = data.isInternalTransfer
      ? this.transactionService.giroconto(request)
      : this.transactionService.transfer(request);

    call.subscribe({
      next: () => {
        this.isProcessing.set(false);
        // Non cancelliamo transferState qui: transfer-success.component.ts
        // legge ancora questi dati per mostrare la ricevuta, e li cancella
        // lui stesso quando l'utente torna alla dashboard.
        this.router.navigate(['/transfer/success']);
      },
      error: (err) => {
        this.isProcessing.set(false);
        this.errorMessage.set(err?.error?.message ?? 'Operazione non riuscita. Riprova.');
      },
    });
  }
}
