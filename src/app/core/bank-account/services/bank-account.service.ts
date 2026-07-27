import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiBankAccount, ApiOpenedBankAccount, BankAccount } from '../models/bank-account.model';
import { AccountLimits, UpdateAccountLimitsRequest } from '../models/bank-account-admin.model';

@Injectable({
  providedIn: 'root',
})
export class BankAccountService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/bank-accounts`;

  openBankAccount(initialBalance?: number): Observable<BankAccount> {
    const body = initialBalance != null ? { initialBalance } : {};
    return this.http.post<ApiOpenedBankAccount>(`${this.baseUrl}/opening`, body).pipe(
      map((item): BankAccount => ({
        id: item.id,
        bankAccountType: 'Conto Corrente ' + item.status,
        iban: item.iban,
        balance: item.balance,
        contableBalance: item.contableBalance,
        interessiMaturati: 0,
        status: item.status,
      })),
    );
  }

  getUserAccountsReal(): Observable<BankAccount[]> {
    return this.http.get<ApiBankAccount[]>(`${this.baseUrl}/user-accounts`).pipe(
      map((data) =>
        data.map((item): BankAccount => ({
          id: item.id,
          iban: item.iban,
          bankAccountType: 'Conto Corrente ' + item.statusName,
          balance: item.balance,
          contableBalance: item.contableBalance,
          interessiMaturati: 0,
          status: item.statusName,
        })),
      ),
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
