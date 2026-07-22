import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { DecimalPipe, CurrencyPipe, SlicePipe } from '@angular/common';
import { AccountDetailsService, Conto, Transaction } from './services/account_details.service';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-account-detail',
  standalone: true,
  imports: [DecimalPipe, CurrencyPipe, SlicePipe, RouterLink],
  templateUrl: './account-details.component.html',
  styleUrls: ['./account-details.component.scss']
})
export class AccountDetailsPage implements OnInit {
  constructor(private router: Router) {}
  private bankingService = inject(AccountDetailsService);


  // Stato
  filters = ['Tutti', 'Entrate', 'Uscite', 'Investimenti'];
  selectedFilter = signal<string>('Tutti');
  
  accounts = signal<Conto[]>([]);
  account = signal<Conto | null>(null);
  transactions = signal<Transaction[]>([]); // La transazione ora deve avere la prop "incoming"
  isLoading = signal<boolean>(true);
  isSelectorOpen = signal<boolean>(false);
  isModalOpen = signal(false);

  // Computed per filtrare e limitare a 10 elementi
  filteredTransactions = computed(() => {
    const activeFilter = this.selectedFilter();
    const all = this.transactions();

    let filtered = all;

    // Logica di filtro basata sul nuovo flag "incoming" dal backend
    if (activeFilter === 'Entrate') {
      filtered = all.filter(t => t.incoming === true);
    } else if (activeFilter === 'Uscite') {
      filtered = all.filter(t => t.incoming === false);
    } else if (activeFilter !== 'Tutti') {
      // Per altri filtri come "Investimenti", basati su eventuali categorie o "type"
      filtered = all.filter(t => t.category === activeFilter);
    }

    // Ritorna SOLO le ultime 10 transazioni
    return filtered.slice(0, 10);
  });

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading.set(true);
    this.bankingService.getUserAccounts().subscribe({
      next: (conti) => {
        this.accounts.set(conti);
        if (conti.length > 0) this.selectAccount(conti[0]);
        else this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  selectAccount(acc: Conto): void {
    this.account.set(acc);
    this.isSelectorOpen.set(false);
    this.isLoading.set(true);
    this.loadTransfers(acc.id, acc.iban);
  }

  toggleSelector(): void {
    this.isSelectorOpen.update(v => !v);
  }

  private loadTransfers(accountId: number, iban: string): void {
    this.bankingService.getUserTransfers(accountId, iban).subscribe({
      next: (transfers) => {
        this.transactions.set(transfers);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  setFilter(filter: string): void {
    this.selectedFilter.set(filter);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  goToDetail(transactionId: string) {
    // Naviga verso /transactions/TXN-7721-0092-B882
    this.router.navigate(['/transactions', transactionId, 'details']);
  }
}