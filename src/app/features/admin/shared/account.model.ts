export type AccountStatus = 'ATTIVO' | 'IN_ATTESA' | 'RIFIUTATO' | 'CHIUSO';

export interface AccountStats {
  pendingApprovals: number;
  totalManagedAssets: number;
}

export interface AdminAccount {
  id: number;
  iban: string;
  balance: number;
  status: AccountStatus;
  ownerId: number;
  ownerUsername: string;
  ownerFullName: string;
  openingDate: string;
}
