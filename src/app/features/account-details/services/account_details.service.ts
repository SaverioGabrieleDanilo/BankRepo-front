import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';

// --- INTERFACCE ---
export interface Conto {
  id: number;
  tipoConto: string;      // es. 'Conto Corrente Premium'
  iban: string;
  saldoDisponibile: number;
  saldoContabile: number;
  interessiMaturati: number;
}

// L'interfaccia di ciò che arriva dal Server (API)
export interface ApiTransaction {
  transactionId: number;
  iban: string;
  type: string;
  amount: number;
  fee: number;
  status: string;
  timestamp: string;
  incoming: boolean; // <--- AGGIUNTO: Il nuovo flag dal back-end
}

// L'interfaccia di ciò che usa il tuo componente
export interface Transaction {
  id: number;
  title: string;
  category: 'Entrate' | 'Uscite' | 'Investimenti';
  date: string;
  tags: string;
  amount: number;
  icon: string;
  incoming: boolean; // <--- AGGIUNTO: Necessario per il template HTML
}

interface ApiConto {
  id: number;
  iban: string;
  balance: number;
  contableBalance: number;
  statusName: string;
}

// --- SERVICE ---
@Injectable({
  providedIn: 'root'
})
export class AccountDetailsService {
  private http = inject(HttpClient);
  // Sostituisci con il tuo environment o la url corretta
  private baseUrl = 'http://localhost:8080'; 

  getUserAccounts(): Observable<Conto[]> {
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

  getUserTransfers(iban: string): Observable<Transaction[]> {
    return this.http.post<ApiTransaction[]>(
      `${this.baseUrl}/api/transactions/bank-account-transfers`, 
      { iban }
    ).pipe(
      map((apiData: ApiTransaction[]) => {
        
        // 1. Ordiniamo i dati dal più recente al più vecchio usando il timestamp
        const sortedData = apiData.sort((a, b) => {
          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        });

        // 2. Mappiamo i dati già ordinati per passarli alla UI
        return sortedData.map(item => ({
          id: item.transactionId,
          title: item.type,
          category: item.incoming ? 'Entrate' : 'Uscite',
          date: new Date(item.timestamp).toLocaleDateString('it-IT'),
          tags: 'Trasferimento',
          amount: item.amount,
          icon: item.incoming ? 'south_east' : 'north_east',
          incoming: item.incoming
        } as Transaction));
      })
    );
  }
}