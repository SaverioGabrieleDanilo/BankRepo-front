import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

// --- INTERFACES ---
export interface Conto {
  id: number;
  tipoConto: string;      // es. 'Conto Corrente Premium'
  iban: string;
  saldoDisponibile: number;
  saldoContabile: number;
  interessiMaturati: number;
  status: string;
}

// The interface your component consumes
export interface Transaction {
  id: number;
  title: string;
  category: 'Income' | 'Expenses' | 'Investments';
  date: string;
  tags: string;
  amount: number;
  icon: string;
  incoming: boolean; // <--- ADDED: Required by the HTML template
}

interface ApiConto {
  id: number;
  iban: string;
  balance: number;
  contableBalance: number;
  statusName: string;
}

// POST /api/bank-accounts/opening returns a BankAccountResponse ("status" field, not "statusName")
interface ApiOpenedConto {
  id: number;
  iban: string;
  balance: number;
  contableBalance: number;
  status: string;
}

// GET /api/bank-accounts/{id}/transactions returns a Page<TransactionAdminResponse>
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
  updatedAt?: string;
}

export interface UpdateAccountLimitsRequest {
  dailyWithdrawalLimit: number;
  singleTransactionLimit: number;
  monthlyTransferLimit: number;
}

export type DepositType = 'CASH' | 'CHECK';

export interface DepositRequest {
  iban: string;
  amount: number;
  description?: string;
  depositType: DepositType;
  itemsCount: number;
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
        interessiMaturati: 0, // Se non arriva dall'API
        status: item.statusName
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
        interessiMaturati: 0,
        status: item.status
      }))
    );
  }

  // The backend doesn't identify transactions by IBAN but by account id:
  // GET /api/bank-accounts/{id}/transactions. ownIban is only used client-side to
  // figure out whether a transaction is incoming or outgoing relative to THIS account.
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
          category: incoming ? 'Income' : 'Expenses',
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

  // Self-service: the backend allows the CUSTOMER to modify the limits
  // only for their own account (ownership check on the server side).
  updateLimits(accountId: number, request: UpdateAccountLimitsRequest): Observable<AccountLimits> {
    return this.http.put<AccountLimits>(`${this.baseUrl}/bank-accounts/${accountId}/limits`, request);
  }

  // Self-service deposit: the backend only accepts it if the account status is ACTIVE.
  depositToAccount(request: DepositRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/transactions/deposit`, request);
  }
}