import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

// --- INTERFACCE ---
export interface Conto {
  id: number;
  tipoConto: string;      // es. 'Conto Corrente Premium'
  iban: string;
  saldoDisponibile: number;
  saldoContabile: number;
  interessiMaturati: number;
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

// POST /api/bank-accounts/opening ritorna un BankAccountResponse (campo "status", non "statusName")
interface ApiOpenedConto {
  id: number;
  iban: string;
  balance: number;
  contableBalance: number;
  status: string;
}

// GET /api/bank-accounts/{id}/transactions ritorna una Page<TransactionAdminResponse>
interface ApiPage<T> {
  content: T[];
}

interface ApiAccountTransaction {
  id: number;
  type: string;
  amount: number;
  status: string;
  description: string | null;
  transactionDate: string;
  payerIban: string | null;
  payeeIban: string | null;
}

const TYPE_ICON: Record<string, string> = {
  BANK_TRANSFER: 'sync_alt',
  INTERNAL_TRANSFER: 'sync_alt',
  DEPOSIT: 'savings',
  WITHDRAWAL: 'atm',
};

export interface AccountLimits {
  accountId: number;
  dailyWithdrawalLimit: number;
  singleTransactionLimit: number;
  monthlyTransferLimit: number;
  dailyWithdrawalUsed: number;
  monthlyTransferUsed: number;
}

// --- SERVICE ---
@Injectable({
  providedIn: 'root'
})
export class AccountDetailsService {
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
        interessiMaturati: 0 // Se non arriva dall'API
      })))
    );
  }

  openBankAccount(initialBalance?: number): Observable<Conto> {
    const body = initialBalance != null ? { initialBalance } : {};
    return this.http.post<ApiOpenedConto>(`${this.baseUrl}/bank-accounts/opening`, body).pipe(
      map(item => ({
        id: item.id,
        tipoConto: 'Conto Corrente ' + item.status,
        iban: item.iban,
        saldoDisponibile: item.balance,
        saldoContabile: item.contableBalance,
        interessiMaturati: 0
      }))
    );
  }

  // Il backend non identifica le transazioni per IBAN ma per id del conto:
  // GET /api/bank-accounts/{id}/transactions. ownIban serve solo lato client per
  // capire se una transazione e' entrata o uscita rispetto a QUESTO conto.
  getUserTransfers(accountId: number, ownIban: string): Observable<Transaction[]> {
    return this.http.get<ApiPage<ApiAccountTransaction>>(
      `${this.baseUrl}/bank-accounts/${accountId}/transactions`,
      { params: { page: 0, size: 50 } }
    ).pipe(
      map(pageResult => pageResult.content.map(item => {
        const incoming = item.payeeIban === ownIban;
        return {
          id: item.id,
          title: item.description?.trim() || item.type,
          category: incoming ? 'Entrate' : 'Uscite',
          date: new Date(item.transactionDate).toLocaleDateString('it-IT'),
          tags: item.type,
          amount: incoming ? Math.abs(item.amount) : -Math.abs(item.amount),
          icon: TYPE_ICON[item.type] ?? 'payments',
          incoming,
        } satisfies Transaction;
      }))
    );
  }

  getLimits(accountId: number): Observable<AccountLimits> {
    return this.http.get<AccountLimits>(`${this.baseUrl}/bank-accounts/${accountId}/limits`);
  }
}