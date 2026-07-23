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

  // --- STATE SIGNALS ---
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

  // Usage percentage of the daily withdrawal limit (the only "usage" data
  // the backend exposes: there's no cumulative for the single-transaction
  // limit, which is a per-operation cap, not an allowance).
  dailyWithdrawalUsage = signal(0);

  ngOnInit(): void {
    this.accountService.getUserAccounts().subscribe({
      next: (conti: Conto[]) => {
        if (conti.length === 0) {
          this.isLoading.set(false);
          return;
        }
        const firstAccount = conti[0];
        this.account.set({
          name: firstAccount.tipoConto,
          iban: firstAccount.iban,
          availableBalance: firstAccount.saldoDisponibile,
          accountingBalance: firstAccount.saldoContabile,
          interestEarned: firstAccount.interessiMaturati
        });
        this.loadLimits(firstAccount.id);
        this.loadTransactions(firstAccount.id, firstAccount.iban);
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

  // --- ACTIONS ---
  onBack(): void {
    window.history.back();
  }

  editLimits(): void {
    // No self-service limits-editing screen exists yet on the customer side
    // (employee-account-limits is a tool for operators/admins on an account
    // of their choosing, not suited for a direct redirect here).
    console.log('Navigation to edit limits not yet implemented on the customer side...');
  }

  downloadStatement(): void {
    console.log('Download account statement...');
  }
}
