import { Injectable, inject, signal } from '@angular/core';
import { map, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';

export interface TransferData {
  source: string;              // Es. "Conto Corrente" (usato per la grafica)
  sourceIban: string;          // Es. "IT60X..." (l'IBAN reale per l'API)
  sourceBalance: number;       // Saldo disponibile del conto sorgente (per il riepilogo desktop)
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
  tipoConto: string;      // es. 'Conto Corrente Premium'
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
  private baseUrl = 'http://localhost:8080'; 
  
    getUserAccounts(): Observable<any[]> {
      return this.http.get<ApiConto[]>(`${this.baseUrl}/api/conti/user-accounts`).pipe(
        map(data => data.map(item => ({
          id: item.id,
          iban: item.iban,
          tipoConto: 'Conto Corrente ' + item.statusName,
          saldoDisponibile: item.balance,
          saldoContabile: item.contableBalance,
          interessiMaturati: 0 // Se non arriva dall'API
        })))
      );
    }

  setTransferData(data: TransferData) {
    this.transferData.set(data);
  }

  clearData() {
    this.transferData.set(null);
  }

//   // Aggiungi questo metodo dentro la classe TransferStateService
// executeTransfer(payload: TransferData): Observable<any> {
//   // Prepariamo il payload formattato per il tuo backend
//   const body = {
//     sourceIban: this.accounts().find(a => a.tipoConto === payload.source)?.iban || '',
//     destinationIban: payload.recipientIban.replace(/\s+/g, '').toUpperCase(),
//     beneficiaryName: payload.recipientName,
//     amount: payload.amount,
//     description: payload.reason,
//     // Qui puoi mappare se è interno (giroconto) o esterno in base a payload.isInternalTransfer
//     type: payload.isInternalTransfer ? 'GIROCONTO' : 'SEPA' 
//   };

//   return this.http.post(`${this.baseUrl}/api/conti/execute-transfer`, body);
// }
}