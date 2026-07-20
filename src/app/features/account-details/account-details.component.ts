import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { DecimalPipe, CurrencyPipe, SlicePipe } from '@angular/common';
import { AccountDetailsService, Conto, Transaction } from './services/account_details.service';

@Component({
  selector: 'app-account-detail',
  standalone: true,
  imports: [DecimalPipe, CurrencyPipe, SlicePipe],
  templateUrl: './account-details.component.html',
  styleUrls: ['./account-details.component.scss']
})
export class AccountDetailsPage implements OnInit {
  private bankingService = inject(AccountDetailsService);

  // Stato
  filters = ['Tutti', 'Entrate', 'Uscite', 'Investimenti'];
  selectedFilter = signal<string>('Tutti');
  
  accounts = signal<Conto[]>([]); // <--- AGGIUNTO
  account = signal<Conto | null>(null); // Il conto attualmente visualizzato
  transactions = signal<Transaction[]>([]);
  isLoading = signal<boolean>(true);
  isSelectorOpen = signal<boolean>(false); // <--- AGGIUNTO per il dropdown

  filteredTransactions = computed(() => {
    const activeFilter = this.selectedFilter();
    const all = this.transactions();
    return activeFilter === 'Tutti' ? all : all.filter(t => t.category === activeFilter);
  });

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading.set(true);
    this.bankingService.getUserAccounts().subscribe({
      next: (conti) => {
        this.accounts.set(conti); // <--- POPOLIAMO LA LISTA
        if (conti.length > 0) this.selectAccount(conti[0]);
        else this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  // Metodo unificato per cambiare conto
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

  // Aggiungi questo segnale nello stato del componente
isModalOpen = signal(false);

// Metodo per chiudere la modale
closeModal(): void {
  this.isModalOpen.set(false);
}
}