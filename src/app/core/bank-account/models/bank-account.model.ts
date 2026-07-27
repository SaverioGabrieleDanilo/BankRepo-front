export interface ApiBankAccount {
  id: number;
  iban: string;
  balance: number;
  contableBalance: number;
  statusName: string;
  userId?: number;
  openingDate?: string;
  createdAt?: string;
}

export interface BankAccount {
  id: number;
  tipoConto: string;      // Es. 'Conto Corrente Active'
  iban: string;
  saldoDisponibile: number;
  saldoContabile: number;
  interessiMaturati: number;
  status: string;
}