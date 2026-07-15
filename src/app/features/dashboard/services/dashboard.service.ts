import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TransactionResponse } from '../activity-item/activity-item.component';

// Spostata qui per pulizia architetturale
export interface BankAccountBackend {
  id: number;
  iban: string;
  balance: number;
  contableBalance: number;
  userId: number;
  statusName: string;
  openingDate: string;
  createdAt: string;
}

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private http = inject(HttpClient);

  // NOTA: Adatta questi URL se differiscono da quelli reali del tuo backend
  private readonly accountsUrl = 'http://localhost:8080/api/conti/user-accounts';
  private readonly transactionsUrl = 'http://localhost:8080/api/transactions/user-transfers';

  getAccounts(): Observable<BankAccountBackend[]> {
    return this.http.get<BankAccountBackend[]>(this.accountsUrl);
  }

  getTransactions(): Observable<TransactionResponse[]> {
    return this.http.get<TransactionResponse[]>(this.transactionsUrl);
  }
}