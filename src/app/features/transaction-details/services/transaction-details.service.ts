import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PartyInfo {
  firstName: string;
  lastName: string;
  iban: string;
}

export interface TransactionDetail {
  id: string;
  amount: number;
  date: string | Date;
  cause: string;
  sender: PartyInfo;
  recipient: PartyInfo;
}

@Injectable({
  providedIn: 'root'
})
export class TransactionService { // (o la classe del tuo service esistente)

  private apiUrl = 'http://localhost:8080/api/transactions'; // Modifica con il tuo url base

  constructor(private http: HttpClient) {}

  getTransactionDetails(id: string | number): Observable<TransactionDetail> {
    return this.http.get<TransactionDetail>(`${this.apiUrl}/${id}/details`);
  }
}