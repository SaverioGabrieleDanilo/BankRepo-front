import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page } from './user.service';

export type AccountStatus = 'ATTIVO' | 'IN_ATTESA' | 'RIFIUTATO' | 'CHIUSO';

export interface BankAccountAdmin {
  id: number;
  iban: string;
  balance: number;
  status: AccountStatus;
  ownerId: number;
  ownerUsername: string;
  ownerFullName: string;
  openingDate: string;
}

export interface AccountLimitsPayload {
  dailyWithdrawalLimit: number;
  singleTransactionLimit: number;
  monthlyTransferLimit: number;
}

export interface AccountLimitsResponse extends AccountLimitsPayload {
  accountId: number;
  dailyWithdrawalUsed: number;
  monthlyTransferUsed: number;
  updatedAt: string;
}

export interface AccountStats {
  pendingApprovals: number;
  totalManagedAssets: number;
}

@Injectable({ providedIn: 'root' })
export class AccountAdminService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/bank-accounts`;

  // Il backend non espone un filtro per stato: si pagina e si filtra lato
  // client (vedi anche employee.component.ts).
  getAccounts(page = 0, size = 100): Observable<Page<BankAccountAdmin>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<Page<BankAccountAdmin>>(this.baseUrl, { params });
  }

  approve(accountId: number, approved: boolean): Observable<unknown> {
    return this.http.patch(`${this.baseUrl}/${accountId}/approve`, { approved });
  }

  getStats(): Observable<AccountStats> {
    return this.http.get<AccountStats>(`${this.baseUrl}/stats`);
  }

  changeStatus(accountId: number, status: AccountStatus): Observable<BankAccountAdmin> {
    return this.http.patch<BankAccountAdmin>(`${this.baseUrl}/${accountId}/status`, { status });
  }

  getLimits(accountId: number): Observable<AccountLimitsResponse> {
    return this.http.get<AccountLimitsResponse>(`${this.baseUrl}/${accountId}/limits`);
  }

  updateLimits(accountId: number, payload: AccountLimitsPayload): Observable<AccountLimitsResponse> {
    return this.http.put<AccountLimitsResponse>(`${this.baseUrl}/${accountId}/limits`, payload);
  }
}
