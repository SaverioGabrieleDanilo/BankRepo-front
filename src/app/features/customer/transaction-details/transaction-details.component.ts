import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { TransactionDetail } from '../../../core/transaction/models/transaction.model';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { TransactionDetailsSkeleton } from './transaction-details-skeleton/transaction-details-skeleton.component';
import { ErrorState } from '../../../shared/components/error-state/error-state.component';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-transaction-detail',
  imports: [CurrencyPipe, DatePipe, TransactionDetailsSkeleton, ErrorState, TranslatePipe],
  templateUrl: './transaction-details.component.html',
  styleUrls: ['./transaction-details.component.scss']
})
export class TransactionDetailComponent implements OnInit {
  protected route = inject(ActivatedRoute);
  private transactionDetailsService = inject(TransactionService);
  private translate = inject(TranslateService);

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
      this.errorMessage.set(this.translate.instant('transactionDetails.invalidId'));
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
        this.errorMessage.set(this.translate.instant('transactionDetails.loadError'));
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

  downloadReceiptPdf(): void {
    const tx = this.transaction();
    if (!tx) return;

    const doc = new jsPDF();
    const t = (key: string) => this.translate.instant('transactionDetails.receipt.' + key);

    doc.setFontSize(18);
    doc.text(t('title'), 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`${t('transactionId')}: ${tx.id}`, 14, 28);

    doc.setDrawColor(220);
    doc.line(14, 33, 196, 33);

    doc.setFontSize(22);
    doc.setTextColor(20);
    doc.text(tx.amount.toLocaleString('en-GB', { style: 'currency', currency: 'EUR' }), 14, 46);

    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(new Date(tx.date).toLocaleString('en-GB'), 14, 53);

    autoTable(doc, {
      startY: 62,
      theme: 'plain',
      styles: { fontSize: 10, cellPadding: 2 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 45 } },
      body: [
        [t('sender'), `${tx.sender.firstName} ${tx.sender.lastName}`],
        [t('senderIban'), tx.sender.iban],
        [t('recipient'), `${tx.recipient.firstName} ${tx.recipient.lastName}`],
        [t('recipientIban'), tx.recipient.iban],
        [t('reason'), tx.cause || t('noReasonSpecified')],
      ],
    });

    doc.save(`receipt-${tx.id}.pdf`);
  }
}