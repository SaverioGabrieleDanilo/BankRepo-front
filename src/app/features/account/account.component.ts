import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import {
  AccountDetailsService,
  AccountLimits,
  Conto,
  Transaction,
} from '../account-details/services/account_details.service';

interface AccountData {
  name: string;
  iban: string;
  availableBalance: number;
  accountingBalance: number;
  interestEarned: number;
}

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, CurrencyPipe],
  templateUrl: './account.component.html',
  styleUrls: ['./account.component.scss']
})
export class AccountPage implements OnInit {
  private accountService = inject(AccountDetailsService);

  // --- SIGNALS DI STATO ---
  account = signal<AccountData>({
    name: '',
    iban: '',
    availableBalance: 0,
    accountingBalance: 0,
    interestEarned: 0
  });

  limits = signal<AccountLimits | null>(null);
  recentTransactions = signal<Transaction[]>([]);
  isLoading = signal<boolean>(true);

  // Percentuale di utilizzo del limite di prelievo giornaliero (unico dato di
  // "utilizzo" che il backend espone: non esiste un cumulativo per il limite
  // di singola transazione, che e' un tetto per-operazione, non un plafond).
  dailyWithdrawalUsage = signal(0);

  ngOnInit(): void {
    this.accountService.getUserAccounts().subscribe({
      next: (conti: Conto[]) => {
        if (conti.length === 0) {
          this.isLoading.set(false);
          return;
        }
        const primo = conti[0];
        this.account.set({
          name: primo.tipoConto,
          iban: primo.iban,
          availableBalance: primo.saldoDisponibile,
          accountingBalance: primo.saldoContabile,
          interestEarned: primo.interessiMaturati
        });
        this.loadLimits(primo.id);
        this.loadTransactions(primo.id, primo.iban);
      },
      error: () => this.isLoading.set(false)
    });
  }

  private loadLimits(accountId: number): void {
    this.accountService.getLimits(accountId).subscribe({
      next: (limits) => {
        this.limits.set(limits);
        this.dailyWithdrawalUsage.set(
          limits.dailyWithdrawalLimit > 0
            ? Math.min(100, (limits.dailyWithdrawalUsed / limits.dailyWithdrawalLimit) * 100)
            : 0
        );
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  private loadTransactions(accountId: number, iban: string): void {
    this.accountService.getUserTransfers(accountId, iban).subscribe({
      next: (transactions) => this.recentTransactions.set(transactions.slice(0, 5)),
      error: () => {}
    });
  }

  // --- AZIONI ---
  onBack(): void {
    window.history.back();
  }

  editLimits(): void {
    // Nessuna schermata self-service di modifica massimali esiste ancora
    // lato cliente (employee-account-limits e' un tool per operatori/admin
    // su un conto scelto da loro, non adatto a un redirect diretto qui).
    console.log('Navigazione verso edit limiti non ancora implementata lato cliente...');
  }

  downloadStatement(): void {
    console.log('Download estratto conto...');
  }
}
