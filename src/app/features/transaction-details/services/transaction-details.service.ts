import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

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
export class TransactionDetailsService {

  private baseUrl = `${environment.apiUrl}/transactions`;

  constructor(private http: HttpClient) {}

  getTransactionDetails(id: string | number): Observable<TransactionDetail> {
    return this.http.get<TransactionDetail>(`${this.baseUrl}/${id}/details`);
  }
}