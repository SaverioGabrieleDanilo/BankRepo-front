import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiBankAccount, BankAccount } from '../models/bank-account.model';
import { AccountLimits, UpdateAccountLimitsRequest } from '../models/bank-account-admin.model';

interface ApiOpenedConto {
  id: number;
  iban: string;
  balance: number;
  contableBalance: number;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class BankAccountService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/bank-accounts`;

  getUserAccountsReal(): Observable<BankAccount[]> {
    return this.http.get<ApiBankAccount[]>(`${this.baseUrl}/user-accounts`).pipe(
      map(data => data.map(item => ({
        id: item.id,
        iban: item.iban,
        tipoConto: 'Conto Corrente ' + item.statusName,
        saldoDisponibile: item.balance,
        saldoContabile: item.contableBalance,
        interessiMaturati: 0,
        status: item.statusName
      })))
    );
  }

  openBankAccount(initialBalance?: number): Observable<BankAccount> {
    const body = initialBalance != null ? { initialBalance } : {};
    return this.http.post<ApiOpenedConto>(`${this.baseUrl}/opening`, body).pipe(
      map(item => ({
        id: item.id,
        tipoConto: 'Conto Corrente ' + item.status,
        iban: item.iban,
        saldoDisponibile: item.balance,
        saldoContabile: item.contableBalance,
        interessiMaturati: 0,
        status: item.status
      }))
    );
  }

  getLimits(accountId: number): Observable<AccountLimits> {
    return this.http.get<AccountLimits>(`${this.baseUrl}/${accountId}/limits`);
  }

  updateLimits(accountId: number, request: UpdateAccountLimitsRequest): Observable<AccountLimits> {
    return this.http.put<AccountLimits>(`${this.baseUrl}/${accountId}/limits`, request);
  }

  closeAccount(accountId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${accountId}/closure`, {});
  }
}
