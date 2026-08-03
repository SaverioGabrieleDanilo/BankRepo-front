import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { TransactionService } from '../../../../core/transaction/services/transaction.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-transfer-summary',
  standalone: true,
  // Import DatePipe and CurrencyPipe to format dates and currency in the HTML
  imports: [CommonModule, CurrencyPipe, DatePipe, TranslatePipe],
  templateUrl: './transfer-summary.component.html',
  styleUrls: ['./transfer-summary.component.scss']
})
export class TransferSummaryPage {
  // --- INJECTIONS ---
  private transactionService = inject(TransactionService);
  private router = inject(Router);
  private translate = inject(TranslateService);

  // --- STATE ---
  transferData = this.transactionService.transferData;
  isProcessing = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  // Set today's date for the summary
  executionDate = new Date();

  // Projected balance after the transfer is executed (desktop "Post-Transfer Outlook" card)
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
      ? this.transactionService.internalTransfer(request)
      : this.transactionService.transfer(request);

    call.subscribe({
      next: () => {
        this.isProcessing.set(false);
        // We don't clear transferState here: transfer-success.component.ts
        // still reads this data to show the receipt, and clears it
        // itself when the user returns to the dashboard.
        this.router.navigate(['/transfer/success']);
      },
      error: (err) => {
        this.isProcessing.set(false);
        this.errorMessage.set(err?.error?.message ?? this.translate.instant('transfer.summary.genericError'));
      },
    });
  }
}
