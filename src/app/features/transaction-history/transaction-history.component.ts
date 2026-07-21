import { Component, OnInit, signal, computed, effect, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

// Servizi e Modelli
import { BankAccountService } from '../../core/bank-account/services/bank-account.service';
import { TransferService } from '../../core/transfer/services/transfer.service';
import { Transaction } from '../../core/transfer/models/transfer.model';
import { BankAccount } from '../../core/bank-account/models/bank-account.model';

export type DatePreset = 'all' | '30days' | 'thisMonth' | 'custom';

@Component({
  selector: 'app-transaction-history',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe],
  templateUrl: './transaction-history.component.html',
  styleUrls: ['./transaction-history.component.scss']
})
export class TransactionHistoryComponent implements OnInit {
  private bankAccountService = inject(BankAccountService);
  private transferService = inject(TransferService);
  private router = inject(Router);

  // Stati Reattivi
  accounts = signal<BankAccount[]>([]);
  selectedIban = signal<string>('');
  searchQuery = signal<string>('');
  selectedType = signal<'all' | 'income' | 'expense'>('all');

  // Filtri per Data
  datePreset = signal<DatePreset>('all');
  startDate = signal<string>('');
  endDate = signal<string>('');

  rawTransactions = signal<Transaction[]>([]);
  isLoading = signal<boolean>(false);

  // Conto attualmente selezionato (per mostrare il saldo e i dettagli nella card)
  selectedAccount = computed(() => {
    return this.accounts().find(acc => acc.iban === this.selectedIban());
  });

  // 1. Filtro Combinato (Testo + Tipo + Date Range)
  filteredTransactions = computed(() => {
    let list = this.rawTransactions();
    const query = this.searchQuery().toLowerCase().trim();
    const type = this.selectedType();
    const start = this.startDate();
    const end = this.endDate();

    // Filtro per testo
    if (query) {
      list = list.filter(tx => tx.title.toLowerCase().includes(query));
    }

    // Filtro per tipologia
    if (type === 'income') {
      list = list.filter(tx => tx.incoming);
    } else if (type === 'expense') {
      list = list.filter(tx => !tx.incoming);
    }

    // Filtro per data inizio
    if (start) {
      const startTime = new Date(start).setHours(0, 0, 0, 0);
      list = list.filter(tx => {
        const txTime = this.parseTxDate(tx.date).getTime();
        return txTime >= startTime;
      });
    }

    // Filtro per data fine
    if (end) {
      const endTime = new Date(end).setHours(23, 59, 59, 999);
      list = list.filter(tx => {
        const txTime = this.parseTxDate(tx.date).getTime();
        return txTime <= endTime;
      });
    }

    return list;
  });

  // 2. Calcolo Entrate
  totalIncomes = computed(() => {
    return this.filteredTransactions()
      .filter(tx => tx.incoming)
      .reduce((sum, tx) => sum + tx.amount, 0);
  });

  // 3. Calcolo Uscite
  totalExpenses = computed(() => {
    return this.filteredTransactions()
      .filter(tx => !tx.incoming)
      .reduce((sum, tx) => sum + tx.amount, 0);
  });

  constructor() {
    effect(() => {
      const iban = this.selectedIban();
      if (iban) {
        this.loadTransactions(iban);
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.bankAccountService.getUserAccounts().subscribe({
      next: (data) => {
        this.accounts.set(data);
        if (data.length > 0) {
          this.selectedIban.set(data[0].iban);
        }
      },
      error: (err) => console.error('Errore durante il recupero dei conti:', err)
    });
  }

  private loadTransactions(iban: string): void {
    this.isLoading.set(true);
    this.transferService.getTransfersByIban(iban).subscribe({
      next: (data) => {
        this.rawTransactions.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Errore durante il recupero delle transazioni:', err);
        this.isLoading.set(false);
      }
    });
  }

  // Gestione preset data rapida
  setDatePreset(preset: DatePreset): void {
    this.datePreset.set(preset);
    const today = new Date();

    if (preset === 'all') {
      this.startDate.set('');
      this.endDate.set('');
    } else if (preset === '30days') {
      const past30 = new Date();
      past30.setDate(today.getDate() - 30);
      this.startDate.set(past30.toISOString().split('T')[0]);
      this.endDate.set(today.toISOString().split('T')[0]);
    } else if (preset === 'thisMonth') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      this.startDate.set(firstDay.toISOString().split('T')[0]);
      this.endDate.set(today.toISOString().split('T')[0]);
    }
  }

  goToDetail(txId: number): void {
    this.router.navigate(['/transactions', txId, 'details']);
  }

  // Helper interno per convertire la stringa data 'GG/MM/AAAA' in Date
  private parseTxDate(dateStr: string): Date {
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
    }
    return new Date(dateStr);
  }
}