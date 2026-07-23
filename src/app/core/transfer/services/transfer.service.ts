import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiTransaction, Transaction, TransferFormData } from '../models/transfer.model';

@Injectable({
  providedIn: 'root'
})
export class TransferService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/transactions`;

  // Global signal to manage the transfer state across the form's steps
  readonly currentTransferData = signal<TransferFormData | null>(null);

  // 1. Transaction history filtered for a single account (IBAN)
  getTransfersByIban(iban: string): Observable<Transaction[]> {
    return this.http.get<ApiTransaction[]>(`${this.baseUrl}/by-iban`, { params: { iban } }).pipe(
      map(apiData => this.sortAndMapTransactions(apiData))
    );
  }

  // 2. User's global transaction history (used in the Dashboard)
  getUserGlobalTransfersReal(): Observable<Transaction[]> {
    return this.http.get<ApiTransaction[]>(`${this.baseUrl}/user-transfers`).pipe(
      map(apiData => this.sortAndMapTransactions(apiData))
    );
  }

  // 3. Actual execution of the transfer/internal transfer
  executeTransfer(payload: TransferFormData): Observable<any> {
    const body = {
      sourceIban: payload.sourceIban,
      targetIban: payload.recipientIban.replace(/\s+/g, '').toUpperCase(),
      amount: payload.amount,
      description: payload.reason,
    };
    const endpoint = payload.isInternalTransfer ? 'internal-transfer' : 'transfer';
    return this.http.post(`${this.baseUrl}/${endpoint}`, body);
  }

  // --- Utility methods for the state signal ---
  setTransferData(data: TransferFormData): void {
    this.currentTransferData.set(data);
  }

  clearTransferData(): void {
    this.currentTransferData.set(null);
  }

  // The backend doesn't expose an "incoming" flag: it must be inferred from the type and,
  // for transfers (BANK_TRANSFER/INTERNAL_TRANSFER), from the presence of the fee (only
  // set on the payer side, see TransactionServiceImpl.getUserTransactions).
  private isIncoming(item: ApiTransaction): boolean {
    switch (item.type) {
      case 'DEPOSIT':
        return true;
      case 'WITHDRAWAL':
        return false;
      default:
        return item.fee == null;
    }
  }

  // --- Private mapping helper to avoid code duplication ---
  private sortAndMapTransactions(apiData: ApiTransaction[]): Transaction[] {
    const sorted = apiData.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return sorted.map(item => {
      const incoming = this.isIncoming(item);
      return {
        id: item.transactionId,
        title: item.type,
        category: incoming ? 'Income' : 'Expenses',
        date: new Date(item.timestamp).toLocaleDateString('it-IT'),
        tags: 'Transfer',
        amount: item.amount,
        icon: incoming ? 'south_east' : 'north_east',
        incoming,
        status: item.status
      };
    });
  }
}