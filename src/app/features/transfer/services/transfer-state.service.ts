import { Injectable, inject, signal } from '@angular/core';
import { map, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

export interface TransferData {
  sourceAccountId: number;
  sourceIban: string;
  sourceLabel: string;
  sourceBalance: number;
  isInternalTransfer: boolean;
  recipientName: string;
  recipientIban: string;
  amount: number | null;
  reason: string;
}

interface ApiConto {
  id: number;
  iban: string;
  balance: number;
  contableBalance: number;
  statusName: string;
}

export interface Conto {
  id: number;
  tipoConto: string;      // e.g. 'Conto Corrente Premium'
  iban: string;
  saldoDisponibile: number;
  saldoContabile: number;
  interessiMaturati: number;
}

@Injectable({
  providedIn: 'root'
})
export class TransferStateService {
  readonly transferData = signal<TransferData | null>(null);
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  getUserAccounts(): Observable<Conto[]> {
    return this.http.get<ApiConto[]>(`${this.baseUrl}/bank-accounts/user-accounts`).pipe(
      map(data => data.map(item => ({
        id: item.id,
        iban: item.iban,
        tipoConto: 'Conto Corrente ' + item.statusName,
        saldoDisponibile: item.balance,
        saldoContabile: item.contableBalance,
        interessiMaturati: 0 // If not provided by the API
      })))
    );
  }

  setTransferData(data: TransferData) {
    this.transferData.set(data);
  }

  clearData() {
    this.transferData.set(null);
  }
}
