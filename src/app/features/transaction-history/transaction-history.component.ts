import { Component, OnInit, signal, computed, effect, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

// Servizi e Modelli
import { BankAccountService } from '../../core/bank-account/services/bank-account.service';
import { TransferService } from '../../core/transfer/services/transfer.service';
import { Transaction } from '../../core/transfer/models/transfer.model';
import { BankAccount } from '../../core/bank-account/models/bank-account.model';
import { TransactionHistorySkeleton } from './transaction-history-skeleton/transaction-history-skeleton.component';
import { ErrorState } from '../../shared/components/error-state/error-state.component';

export type DatePreset = 'all' | '30days' | 'thisMonth' | 'custom';

interface TransactionGroup {
  label: string;
  items: Transaction[];
}

interface TransactionStatus {
  label: string;
  cls: 'completed' | 'pending' | 'failed';
}

const PAGE_SIZE = 5;
const MONTH_NAMES_IT = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
];
const ICON_PALETTE = ['icon-blue', 'icon-teal', 'icon-purple', 'icon-orange'];

@Component({
  selector: 'app-transaction-history',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, RouterLink, TransactionHistorySkeleton, ErrorState],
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
  loadError = signal<boolean>(false);

  // Paginazione (vista tabellare desktop)
  currentPage = signal<number>(1);
  readonly pageSize = PAGE_SIZE;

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

  // 4. Transazioni in lavorazione (card "Da Confermare" della vista desktop)
  pendingTransactions = computed(() => {
    return this.filteredTransactions().filter(tx => this.statusInfo(tx).cls === 'pending');
  });

  pendingTotal = computed(() => {
    return this.pendingTransactions().reduce((sum, tx) => sum + tx.amount, 0);
  });

  // 5. Raggruppamento per giorno (vista mobile)
  dayGroups = computed<TransactionGroup[]>(() => {
    const groups: TransactionGroup[] = [];
    for (const tx of this.filteredTransactions()) {
      const label = this.dateLabel(tx);
      let group = groups.find(g => g.label === label);
      if (!group) {
        group = { label, items: [] };
        groups.push(group);
      }
      group.items.push(tx);
    }
    return groups;
  });

  // 6. Paginazione (vista tabellare desktop)
  totalPages = computed(() => Math.max(1, Math.ceil(this.filteredTransactions().length / this.pageSize)));

  paginatedTransactions = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredTransactions().slice(start, start + this.pageSize);
  });

  pageNumbers = computed<(number | '...')[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: (number | '...')[] = [1];
    if (current > 3) pages.push('...');
    for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
      pages.push(p);
    }
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  });

  constructor() {
    effect(() => {
      const iban = this.selectedIban();
      if (iban) {
        this.loadTransactions(iban);
      }
    }, { allowSignalWrites: true });

    // Torna a pagina 1 ogni volta che cambia un filtro o il conto attivo
    effect(() => {
      this.searchQuery();
      this.selectedType();
      this.startDate();
      this.endDate();
      this.selectedIban();
      this.currentPage.set(1);
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.bankAccountService.getUserAccountsReal().subscribe({
      next: (data) => {
        this.accounts.set(data);
        if (data.length > 0) {
          this.selectedIban.set(data[0].iban);
        }
      },
      error: (err) => console.error('Errore durante il recupero dei conti:', err)
    });
  }

  loadTransactions(iban: string): void {
    this.isLoading.set(true);
    this.loadError.set(false);
    this.transferService.getTransfersByIban(iban).subscribe({
      next: (data) => {
        this.rawTransactions.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Errore durante il recupero delle transazioni:', err);
        this.isLoading.set(false);
        this.loadError.set(true);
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

  // Navigazione pagine (vista tabellare desktop)
  goToPage(page: number): void {
    this.currentPage.set(Math.min(Math.max(1, page), this.totalPages()));
  }

  prevPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  // Etichetta leggibile per data ("Oggi", "Ieri" o "12 Settembre")
  dateLabel(tx: Transaction): string {
    const d = this.parseTxDate(tx.date);
    const dCompare = new Date(d);
    dCompare.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (dCompare.getTime() === today.getTime()) return 'Oggi';
    if (dCompare.getTime() === yesterday.getTime()) return 'Ieri';
    return `${d.getDate()} ${MONTH_NAMES_IT[d.getMonth()]}`;
  }

  // Stato leggibile della transazione, derivato dal campo reale restituito dal backend
  statusInfo(tx: Transaction): TransactionStatus {
    const raw = (tx.status || '').toUpperCase();
    if (raw.includes('PEND') || raw.includes('PROCESS')) {
      return { label: 'In Lavorazione', cls: 'pending' };
    }
    if (raw.includes('FAIL') || raw.includes('REJECT') || raw.includes('ERROR')) {
      return { label: 'Fallita', cls: 'failed' };
    }
    return { label: 'Completata', cls: 'completed' };
  }

  // Colore dell'avatar icona, deterministico in base al titolo della transazione
  // (usa il titolo e non incoming/icon perché questi ultimi hanno solo 2 valori possibili
  // e produrrebbero sempre lo stesso colore per tutte le entrate o tutte le uscite)
  iconBgClass(tx: Transaction): string {
    const key = tx.title || '';
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash + key.charCodeAt(i)) % ICON_PALETTE.length;
    }
    return ICON_PALETTE[hash];
  }

  // Maschera l'IBAN mostrando solo le ultime 4 cifre
  maskIban(iban: string | undefined): string {
    if (!iban) return '';
    const clean = iban.replace(/\s+/g, '');
    return '**** ' + clean.slice(-4);
  }

  // Esporta le transazioni attualmente filtrate in formato CSV
  exportCsv(): void {
    const rows = this.filteredTransactions();
    const header = ['Data', 'Descrizione', 'Categoria', 'Stato', 'Importo'];
    const lines = [header.join(';')];

    for (const tx of rows) {
      const amount = (tx.incoming ? '' : '-') + tx.amount.toFixed(2);
      const values = [tx.date, tx.title, tx.category, this.statusInfo(tx).label, amount];
      lines.push(values.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';'));
    }

    const csv = '﻿' + lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `movimenti-${this.selectedIban() || 'conto'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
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
