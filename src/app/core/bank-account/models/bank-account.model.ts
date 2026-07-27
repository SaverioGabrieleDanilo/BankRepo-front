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

export interface ApiOpenedBankAccount {
  id: number;
  iban: string;
  balance: number;
  contableBalance: number;
  status: string;
}

export interface BankAccount {
  id: number;
  bankAccountType: string;      // Es. 'Conto Corrente Active'
  iban: string;
  balance: number;
  contableBalance: number;
  interessiMaturati: number;
  status: string;
}