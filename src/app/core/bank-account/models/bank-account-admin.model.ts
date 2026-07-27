export type AccountStatus = 'ACTIVE' | 'PENDING' | 'REJECTED' | 'CLOSED';

export interface BankAccountAdmin {
  id: number;
  iban: string;
  balance: number;
  status: AccountStatus;
  ownerId: number;
  ownerUsername: string;
  ownerFullName: string;
  openingDate: string;
}

export interface AccountLimitsPayload {
  dailyWithdrawalLimit: number;
  singleTransactionLimit: number;
  monthlyTransferLimit: number;
}

export interface AccountLimitsResponse extends AccountLimitsPayload {
  accountId: number;
  dailyWithdrawalUsed: number;
  monthlyTransferUsed: number;
  updatedAt: string;
}

export interface AccountStats {
  pendingApprovals: number;
  totalManagedAssets: number;
}

export type DepositType = 'CASH' | 'CHECK';

export interface DepositRequest {
  iban: string;
  amount: number;
  description?: string;
  depositType: DepositType;
  itemsCount: number;
}

export interface WithdrawRequest {
  iban: string;
  amount: number;
  description?: string;
}

// --- Customer self-service limits ---

export interface AccountLimits {
  accountId: number;
  dailyWithdrawalLimit: number;
  singleTransactionLimit: number;
  monthlyTransferLimit: number;
  dailyWithdrawalUsed: number;
  monthlyTransferUsed: number;
  updatedAt?: string;
}

export interface UpdateAccountLimitsRequest {
  dailyWithdrawalLimit: number;
  singleTransactionLimit: number;
  monthlyTransferLimit: number;
}
