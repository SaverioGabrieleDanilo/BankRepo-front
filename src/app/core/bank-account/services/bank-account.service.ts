import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, of } from 'rxjs';
import { ApiBankAccount, BankAccount } from '../models/bank-account.model';

@Injectable({
  providedIn: 'root'
})
export class BankAccountService {
  private http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/api/conti';

  // TEMP-QA-MOCK
  getUserAccounts(): Observable<BankAccount[]> {
    return of([
      { id: 1, iban: 'IT60X0542811101000000123456', tipoConto: 'Conto Corrente', saldoDisponibile: 128430.22, saldoContabile: 128900.00, interessiMaturati: 0 },
      { id: 2, iban: 'IT60X0542811101000000654321', tipoConto: 'Conto Risparmio', saldoDisponibile: 84069.78, saldoContabile: 84069.78, interessiMaturati: 0 },
    ]);
  }

  // Sostituisce i vecchi metodi duplicati in AccountDetails e TransferState
  getUserAccountsReal(): Observable<BankAccount[]> {
    return this.http.get<ApiBankAccount[]>(`${this.baseUrl}/user-accounts`).pipe(
      map(data => data.map(item => ({
        id: item.id,
        iban: item.iban,
        tipoConto: 'Conto Corrente ' + item.statusName,
        saldoDisponibile: item.balance,
        saldoContabile: item.contableBalance,
        interessiMaturati: 0
      })))
    );
  }
}