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

  // Signal globale per gestire lo stato del bonifico tra i vari step del form
  readonly currentTransferData = signal<TransferFormData | null>(null);

  // 1. Storico transazioni filtrato per singolo conto (IBAN)
  getTransfersByIban(iban: string): Observable<Transaction[]> {
    return this.http.get<ApiTransaction[]>(`${this.baseUrl}/by-iban`, { params: { iban } }).pipe(
      map(apiData => this.sortAndMapTransactions(apiData))
    );
  }

  // 2. Storico transazioni globale dell'utente (usato nella Dashboard)
  getUserGlobalTransfersReal(): Observable<Transaction[]> {
    return this.http.get<ApiTransaction[]>(`${this.baseUrl}/user-transfers`).pipe(
      map(apiData => this.sortAndMapTransactions(apiData))
    );
  }

  // 3. Esecuzione fisica del bonifico/giroconto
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

  // --- Metodi di utilità per il Signal dello stato ---
  setTransferData(data: TransferFormData): void {
    this.currentTransferData.set(data);
  }

  clearTransferData(): void {
    this.currentTransferData.set(null);
  }

  // Il backend non espone un flag "incoming": va dedotto dal tipo e, per i
  // trasferimenti (BANK_TRANSFER/INTERNAL_TRANSFER), dalla presenza della fee (valorizzata
  // solo lato payer, vedi TransactionServiceImpl.getUserTransactions).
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

  // --- Helper privato di mappatura per evitare duplicazioni di codice ---
  private sortAndMapTransactions(apiData: ApiTransaction[]): Transaction[] {
    const sorted = apiData.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return sorted.map(item => {
      const incoming = this.isIncoming(item);
      return {
        id: item.transactionId,
        title: item.type,
        category: incoming ? 'Entrate' : 'Uscite',
        date: new Date(item.timestamp).toLocaleDateString('it-IT'),
        tags: 'Trasferimento',
        amount: item.amount,
        icon: incoming ? 'south_east' : 'north_east',
        incoming,
        status: item.status
      };
    });
  }
}