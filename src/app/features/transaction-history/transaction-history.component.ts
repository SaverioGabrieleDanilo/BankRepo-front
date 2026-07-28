import { Component, OnInit, signal, computed, effect, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Services and Models
import { BankAccountService } from '../../core/bank-account/services/bank-account.service';
import { TransactionService } from '../../core/transaction/services/transaction.service';
import { Transaction } from '../../core/transaction/models/transaction.model';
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
const ICON_PALETTE = ['icon-blue', 'icon-teal', 'icon-purple', 'icon-orange'];

@Component({
  selector: 'app-transaction-history',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, RouterLink, TransactionHistorySkeleton, ErrorState, TranslatePipe],
  templateUrl: './transaction-history.component.html',
  styleUrls: ['./transaction-history.component.scss']
})
export class TransactionHistoryComponent implements OnInit {
  private bankAccountService = inject(BankAccountService);
  private transactionService = inject(TransactionService);
  private router = inject(Router);
  private translate = inject(TranslateService);

  // Reactive State
  accounts = signal<BankAccount[]>([]);
  selectedIban = signal<string>('');
  searchQuery = signal<string>('');
  selectedType = signal<'all' | 'income' | 'expense'>('all');

  // Date Filters
  datePreset = signal<DatePreset>('all');
  startDate = signal<string>('');
  endDate = signal<string>('');

  rawTransactions = signal<Transaction[]>([]);
  isLoading = signal<boolean>(false);
  loadError = signal<boolean>(false);

  // Pagination (desktop table view)
  currentPage = signal<number>(1);
  readonly pageSize = PAGE_SIZE;

  // Currently selected account (to show balance and details in the card)
  selectedAccount = computed(() => {
    return this.accounts().find(acc => acc.iban === this.selectedIban());
  });

  // 1. Combined Filter (Text + Type + Date Range)
  filteredTransactions = computed(() => {
    let list = this.rawTransactions();
    const query = this.searchQuery().toLowerCase().trim();
    const type = this.selectedType();
    const start = this.startDate();
    const end = this.endDate();

    // Text filter
    if (query) {
      list = list.filter(tx => tx.title.toLowerCase().includes(query));
    }

    // Type filter
    if (type === 'income') {
      list = list.filter(tx => tx.incoming);
    } else if (type === 'expense') {
      list = list.filter(tx => !tx.incoming);
    }

    // Start date filter
    if (start) {
      const startTime = new Date(start).setHours(0, 0, 0, 0);
      list = list.filter(tx => {
        const txTime = this.parseTxDate(tx.date).getTime();
        return txTime >= startTime;
      });
    }

    // End date filter
    if (end) {
      const endTime = new Date(end).setHours(23, 59, 59, 999);
      list = list.filter(tx => {
        const txTime = this.parseTxDate(tx.date).getTime();
        return txTime <= endTime;
      });
    }

    return list;
  });

  // 2. Compute Income
  totalIncomes = computed(() => {
    return this.filteredTransactions()
      .filter(tx => tx.incoming)
      .reduce((sum, tx) => sum + tx.amount, 0);
  });

  // 3. Compute Expenses
  totalExpenses = computed(() => {
    return this.filteredTransactions()
      .filter(tx => !tx.incoming)
      .reduce((sum, tx) => sum + tx.amount, 0);
  });

  // 4. Pending transactions (the "Pending" card in the desktop view)
  pendingTransactions = computed(() => {
    return this.filteredTransactions().filter(tx => this.statusInfo(tx).cls === 'pending');
  });

  pendingTotal = computed(() => {
    return this.pendingTransactions().reduce((sum, tx) => sum + tx.amount, 0);
  });

  // 5. Grouping by day (mobile view)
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

  // 6. Pagination (desktop table view)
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

    // Return to page 1 whenever a filter or the active account changes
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
      error: (err) => console.error('Error while retrieving accounts:', err)
    });
  }

  loadTransactions(iban: string): void {
    this.isLoading.set(true);
    this.loadError.set(false);
    this.transactionService.getTransfersByIban(iban).subscribe({
      next: (data) => {
        this.rawTransactions.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error while retrieving transactions:', err);
        this.isLoading.set(false);
        this.loadError.set(true);
      }
    });
  }

  // Quick date preset handling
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

  // Page navigation (desktop table view)
  goToPage(page: number): void {
    this.currentPage.set(Math.min(Math.max(1, page), this.totalPages()));
  }

  prevPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  // Readable date label ("Today", "Yesterday" or "12 September")
  dateLabel(tx: Transaction): string {
    const d = this.parseTxDate(tx.date);
    const dCompare = new Date(d);
    dCompare.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (dCompare.getTime() === today.getTime()) return this.translate.instant('transactionHistory.today');
    if (dCompare.getTime() === yesterday.getTime()) return this.translate.instant('transactionHistory.yesterday');
    const months = this.translate.instant('transactionHistory.months') as string[];
    return `${d.getDate()} ${months[d.getMonth()]}`;
  }

  // Readable transaction status, derived from the actual field returned by the backend
  statusInfo(tx: Transaction): TransactionStatus {
    const raw = (tx.status || '').toUpperCase();
    if (raw.includes('PEND') || raw.includes('PROCESS')) {
      return { label: this.translate.instant('transactionHistory.status.processing'), cls: 'pending' };
    }
    if (raw.includes('FAIL') || raw.includes('REJECT') || raw.includes('ERROR')) {
      return { label: this.translate.instant('transactionHistory.status.failed'), cls: 'failed' };
    }
    return { label: this.translate.instant('transactionHistory.status.completed'), cls: 'completed' };
  }

  // Icon avatar color, deterministic based on the transaction title
  // (uses the title rather than incoming/icon because those only have 2 possible values
  // and would always produce the same color for all income or all expenses)
  iconBgClass(tx: Transaction): string {
    const key = tx.title || '';
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash + key.charCodeAt(i)) % ICON_PALETTE.length;
    }
    return ICON_PALETTE[hash];
  }

  // Masks the IBAN showing only the last 4 digits
  maskIban(iban: string | undefined): string {
    if (!iban) return '';
    const clean = iban.replace(/\s+/g, '');
    return '**** ' + clean.slice(-4);
  }

  // Exports the currently filtered transactions in CSV format
  exportCsv(): void {
    const rows = this.filteredTransactions();
    const header = [
      this.translate.instant('transactionHistory.export.date'),
      this.translate.instant('transactionHistory.export.description'),
      this.translate.instant('transactionHistory.export.category'),
      this.translate.instant('transactionHistory.export.status'),
      this.translate.instant('transactionHistory.export.amount'),
    ];
    const lines = [header.join(';')];

    for (const tx of rows) {
      const amount = (tx.incoming ? '' : '-') + tx.amount.toFixed(2);
      const values = [tx.date, tx.title, tx.category, this.statusInfo(tx).label, amount];
      lines.push(values.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';'));
    }

    const csv = '﻿' + lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    this.triggerDownload(blob, `transactions-${this.selectedIban() || 'account'}.csv`);
  }

  // Exports the currently filtered transactions in PDF format
  exportPdf(): void {
    const rows = this.filteredTransactions();
    if (rows.length === 0) return;

    const doc = new jsPDF();
    const account = this.selectedAccount();

    doc.setFontSize(16);
    doc.text(this.translate.instant('transactionHistory.title'), 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`${this.translate.instant('transactionHistory.pdf.account')} ${account?.bankAccountType ?? ''} — ${this.selectedIban()}`, 14, 25);
    doc.text(`${this.translate.instant('transactionHistory.pdf.generatedOn')} ${new Date().toLocaleDateString('en-GB')}`, 14, 30);

    autoTable(doc, {
      startY: 36,
      head: [[
        this.translate.instant('transactionHistory.export.date'),
        this.translate.instant('transactionHistory.export.description'),
        this.translate.instant('transactionHistory.export.category'),
        this.translate.instant('transactionHistory.export.status'),
        this.translate.instant('transactionHistory.export.amount'),
      ]],
      body: rows.map((tx) => [
        tx.date,
        tx.title,
        tx.category,
        this.statusInfo(tx).label,
        `${tx.incoming ? '+' : '-'}${tx.amount.toFixed(2)} EUR`,
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [30, 64, 175] },
    });

    doc.save(`transactions-${this.selectedIban() || 'account'}.pdf`);
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  // Internal helper to convert a 'DD/MM/YYYY' date string into a Date
  private parseTxDate(dateStr: string): Date {
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
    }
    return new Date(dateStr);
  }
}
