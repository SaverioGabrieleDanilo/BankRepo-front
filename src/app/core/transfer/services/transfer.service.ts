import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, of } from 'rxjs';
import { ApiTransaction, Transaction, TransferFormData } from '../models/transfer.model';

@Injectable({
  providedIn: 'root'
})
export class TransferService {
  private http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080';

  // Signal globale per gestire lo stato del bonifico tra i vari step del form
  readonly currentTransferData = signal<TransferFormData | null>(null);

  // 1. Storico transazioni filtrato per singolo conto (IBAN)
  getTransfersByIban(iban: string): Observable<Transaction[]> {
    return this.http.post<ApiTransaction[]>(
      `${this.baseUrl}/api/transactions/bank-account-transfers`, 
      { iban }
    ).pipe(
      map(apiData => this.sortAndMapTransactions(apiData))
    );
  }

  // TEMP-QA-MOCK
  getUserGlobalTransfers(): Observable<Transaction[]> {
    return of([
      { id: 1, title: 'Apple Store', date: 'Oggi, 10:24', amount: 1299, incoming: false } as unknown as Transaction,
      { id: 2, title: 'Monthly Salary', date: 'Ieri', amount: 8500, incoming: true } as unknown as Transaction,
      { id: 3, title: 'The Grill House', date: '24 Ott', amount: 84.20, incoming: false } as unknown as Transaction,
      { id: 4, title: 'British Airways', date: '22 Ott', amount: 2120, incoming: false } as unknown as Transaction,
    ]);
  }

  // 2. Storico transazioni globale dell'utente (usato nella Dashboard)
  getUserGlobalTransfersReal(): Observable<Transaction[]> {
    return this.http.get<ApiTransaction[]>(`${this.baseUrl}/api/transactions/user-transfers`).pipe(
      map(apiData => this.sortAndMapTransactions(apiData))
    );
  }

  // 3. Esecuzione fisica del bonifico/giroconto
  executeTransfer(payload: TransferFormData): Observable<any> {
    const body = {
      sourceIban: payload.sourceIban,
      destinationIban: payload.recipientIban.replace(/\s+/g, '').toUpperCase(),
      beneficiaryName: payload.recipientName,
      amount: payload.amount,
      description: payload.reason,
      type: payload.isInternalTransfer ? 'GIROCONTO' : 'SEPA' 
    };
    return this.http.post(`${this.baseUrl}/api/conti/execute-transfer`, body);
  }

  // --- Metodi di utilità per il Signal dello stato ---
  setTransferData(data: TransferFormData): void {
    this.currentTransferData.set(data);
  }

  clearTransferData(): void {
    this.currentTransferData.set(null);
  }

  // --- Helper privato di mappatura per evitare duplicazioni di codice ---
  private sortAndMapTransactions(apiData: ApiTransaction[]): Transaction[] {
    const sorted = apiData.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    return sorted.map(item => ({
      id: item.transactionId,
      title: item.type,
      category: item.incoming ? 'Entrate' : 'Uscite',
      date: new Date(item.timestamp).toLocaleDateString('it-IT'),
      tags: 'Trasferimento',
      amount: item.amount,
      icon: item.incoming ? 'south_east' : 'north_east',
      incoming: item.incoming,
      status: item.status
    }));
  }
}