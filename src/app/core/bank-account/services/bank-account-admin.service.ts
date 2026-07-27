import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Page } from '../../user/models/user.model';
import {
  AccountLimitsPayload,
  AccountLimitsResponse,
  AccountStats,
  AccountStatus,
  BankAccountAdmin,
  DepositRequest,
  WithdrawRequest,
} from '../models/bank-account-admin.model';

@Injectable({ providedIn: 'root' })
export class AccountAdminService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/bank-accounts`;
  private transactionsUrl = `${environment.apiUrl}/transactions`;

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

  deposit(request: DepositRequest): Observable<unknown> {
    return this.http.post(`${this.transactionsUrl}/deposit`, request);
  }

  withdraw(request: WithdrawRequest): Observable<unknown> {
    return this.http.post(`${this.transactionsUrl}/withdraw`, request);
  }
}
