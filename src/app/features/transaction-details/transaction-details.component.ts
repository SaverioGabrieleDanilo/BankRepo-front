import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TransactionService } from '../../core/transaction/services/transaction.service';
import { TransactionDetail } from '../../core/transaction/models/transaction.model';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { TransactionDetailsSkeleton } from './transaction-details-skeleton/transaction-details-skeleton.component';
import { ErrorState } from '../../shared/components/error-state/error-state.component';

@Component({
  selector: 'app-transaction-detail',
  imports: [CurrencyPipe, DatePipe, TransactionDetailsSkeleton, ErrorState],
  templateUrl: './transaction-details.component.html',
  styleUrls: ['./transaction-details.component.scss']
})
export class TransactionDetailComponent implements OnInit {
  protected route = inject(ActivatedRoute);
  private transactionDetailsService = inject(TransactionService);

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
    this.transactionDetailsService.getTransactionDetails(id).subscribe({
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