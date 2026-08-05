import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Page } from '../../user/models/user.model';
import {
  AdminTransaction,
  ApiAccountTransaction,
  ApiTransaction,
  MoneyTransferRequest,
  Transaction,
  TransactionAdmin,
  TransactionDetail,
  TransactionResult,
  TransferFormData,
} from '../models/transaction.model';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/transactions`;

  // --- Transfer wizard state ---
  // Stored here (rather than passed via router state) so it survives navigation
  // between the /transfer/data -> /transfer/summary -> /transfer/success steps,
  // guarded by TransferDataGuard which redirects back to step 1 if this is null.
  readonly transferData = signal<TransferFormData | null>(null);

  setTransferData(data: TransferFormData): void {
    this.transferData.set(data);
  }

  clearTransferData(): void {
    this.transferData.set(null);
  }

  // --- Transfer execution ---

  transfer(request: MoneyTransferRequest): Observable<TransactionResult> {
    return this.http.post<TransactionResult>(`${this.baseUrl}/transfer`, request);
  }

  internalTransfer(request: MoneyTransferRequest): Observable<TransactionResult> {
    return this.http.post<TransactionResult>(`${this.baseUrl}/internal-transfer`, request);
  }

  executeTransfer(payload: TransferFormData): Observable<unknown> {
    const body = {
      sourceIban: payload.sourceIban,
      // Normalize user-typed IBAN (spaces, lowercase) before it hits the backend validator.
      targetIban: payload.recipientIban.replace(/\s+/g, '').toUpperCase(),
      amount: payload.amount,
      description: payload.reason,
    };
    const endpoint = payload.isInternalTransfer ? 'internal-transfer' : 'transfer';
    return this.http.post(`${this.baseUrl}/${endpoint}`, body);
  }

  // --- Transaction history ---

  getTransfersByIban(iban: string): Observable<Transaction[]> {
    return this.http
      .get<ApiTransaction[]>(`${this.baseUrl}/by-iban`, { params: { iban } })
      .pipe(map((apiData) => this.sortAndMapTransactions(apiData)));
  }

  getUserGlobalTransfersReal(): Observable<Transaction[]> {
    return this.http
      .get<ApiTransaction[]>(`${this.baseUrl}/user-transfers`)
      .pipe(map((apiData) => this.sortAndMapTransactions(apiData)));
  }

  getUserTransfers(accountId: number, ownIban: string): Observable<Transaction[]> {
    return this.http
      .get<ApiAccountTransaction>(`${environment.apiUrl}/bank-accounts/${accountId}/transactions`, {
        params: { page: 0, size: 50 },
      })
      .pipe(
        // Response is actually Page<ApiAccountTransaction>, not a bare ApiAccountTransaction;
        // typed `any` here rather than widening the method's declared Observable type above.
        map((pageResult: any) =>
          pageResult.content.map((item: ApiAccountTransaction) => {
            const incoming = item.payeeIban === ownIban;
            return {
              id: item.id,
              title: item.description?.trim() || item.type,
              category: incoming ? 'Income' : 'Expenses',
              date: new Date(item.transactionDate).toLocaleDateString('it-IT'),
              tags: item.type,
              amount: incoming ? Math.abs(item.amount) : -Math.abs(item.amount),
              icon: TYPE_ICON[item.type] ?? 'payments',
              incoming,
            } satisfies Transaction;
          }),
        ),
      );
  }

  // --- Transaction detail ---

  getTransactionDetails(id: string | number): Observable<TransactionDetail> {
    return this.http.get<TransactionDetail>(`${this.baseUrl}/${id}/details`);
  }

  // --- Deposit (self-service) ---

  depositToAccount(request: {
    iban: string;
    amount: number;
    description?: string;
    depositType: string;
    itemsCount: number;
  }): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/deposit`, request);
  }

  // --- Admin ---

  getAdminTransactions(page = 0, size = 20): Observable<Page<TransactionAdmin>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<Page<TransactionAdmin>>(this.baseUrl, { params });
  }

  getTransactions(page = 0, size = 20): Observable<Page<AdminTransaction>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<Page<AdminTransaction>>(this.baseUrl, { params });
  }

  approveTransaction(id: number, approved: boolean): Observable<TransactionResult> {
    return this.http.patch<TransactionResult>(`${this.baseUrl}/${id}/approve`, { approved });
  }

  // --- Private helpers ---

  // Deposits/withdrawals have an obvious direction. For transfers the API doesn't
  // say who paid whom, so we fall back on a quirk of the backend: a fee is only
  // charged to the paying side, so a transfer row with no fee means it's
  // the incoming (payee) side of the transaction.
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

  private sortAndMapTransactions(apiData: ApiTransaction[]): Transaction[] {
    const sorted = apiData.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
    return sorted.map((item) => {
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
        status: item.status,
      };
    });
  }
}

const TYPE_ICON: Record<string, string> = {
  BANK_TRANSFER: 'sync_alt',
  INTERNAL_TRANSFER: 'sync_alt',
  DEPOSIT: 'savings',
  WITHDRAWAL: 'atm',
};
