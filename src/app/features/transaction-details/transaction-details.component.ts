import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TransactionService, TransactionDetail } from './services/transaction-details.service'; // Adatta il percorso
import { CurrencyPipe, DatePipe } from '@angular/common';

@Component({
  selector: 'app-transaction-detail',
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './transaction-details.component.html',
  styleUrls: ['./transaction-details.component.scss']
})
export class TransactionDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private transactionService = inject(TransactionService);

  // Signals per lo stato
  transaction = signal<TransactionDetail | null>(null);
  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);
  isCopied = signal<boolean>(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.fetchTransactionDetails(id);
    } else {
      this.isLoading.set(false);
      this.errorMessage.set('ID transazione non valido.');
    }
  }

  fetchTransactionDetails(id: string): void {
    this.isLoading.set(true);
    this.transactionService.getTransactionDetails(id).subscribe({
      next: (data) => {
        this.transaction.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Errore nel recupero della transazione', err);
        this.errorMessage.set('Impossibile caricare i dettagli della transazione.');
        this.isLoading.set(false);
      }
    });
  }

  copyTransactionId(): void {
    const tx = this.transaction();
    if (tx) {
      navigator.clipboard.writeText(tx.id).then(() => {
        this.isCopied.set(true);
        setTimeout(() => this.isCopied.set(false), 2000);
      });
    }
  }
}