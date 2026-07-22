import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page } from './user.service';

export interface MoneyTransferRequest {
  sourceIban: string;
  targetIban: string;
  amount: number;
  description?: string;
}

export interface TransactionResult {
  transactionId: number;
  iban: string;
  type: string;
  amount: number;
  fee: number;
  updatedBalance: number;
  status: string;
  timestamp: string;
}

export interface TransactionAdmin {
  id: number;
  type: string;
  amount: number;
  status: string;
  description: string | null;
  transactionDate: string;
  payerFullName: string | null;
  payeeFullName: string | null;
}

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/transactions`;

  // Bonifico esterno: destinatario identificato solo per IBAN (nessun campo
  // banca/nome beneficiario nel backend).
  transfer(request: MoneyTransferRequest): Observable<TransactionResult> {
    return this.http.post<TransactionResult>(`${this.baseUrl}/transfer`, request);
  }

  // Giroconto: stessa forma della richiesta di transfer(), ma il backend
  // valida che sourceIban e targetIban appartengano allo stesso titolare.
  giroconto(request: MoneyTransferRequest): Observable<TransactionResult> {
    return this.http.post<TransactionResult>(`${this.baseUrl}/internal-transfer`, request);
  }

  // GET /api/transactions (admin, paginato) - non supporta ordinamento
  // esplicito, si assume l'ordine restituito dal backend.
  getAdminTransactions(page = 0, size = 20): Observable<Page<TransactionAdmin>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<Page<TransactionAdmin>>(this.baseUrl, { params });
  }
}
