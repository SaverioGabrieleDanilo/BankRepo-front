import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiBankAccount, BankAccount } from '../models/bank-account.model';

@Injectable({
  providedIn: 'root'
})
export class BankAccountService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/bank-accounts`;

  // Sostituisce i vecchi metodi duplicati in AccountDetails e TransferState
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
}