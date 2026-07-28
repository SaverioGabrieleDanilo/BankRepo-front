// --- Backend API response types ---

export interface ApiTransaction {
  transactionId: number;
  iban: string;
  type: string;
  amount: number;
  fee: number | null;
  status: string;
  timestamp: string;
}

export interface ApiAccountTransaction {
  id: number;
  type: string;
  amount: number;
  status: string;
  description: string | null;
  transactionDate: string;
  payerIban: string | null;
  payeeIban: string | null;
}

// --- Admin types ---

export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'BANK_TRANSFER' | 'INTERNAL_TRANSFER';
export type TransactionStatus = 'EXECUTED' | 'PENDING' | 'REJECTED';

export interface TransactionAdmin {
  id: number;
  type: string;
  amount: number;
  status: string;
  description: string | null;
  transactionDate: string;
  payerFullName: string | null;
  payeeFullName: string | null;
}

export interface AdminTransaction {
  id: number;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  description: string | null;
  transactionDate: string;
  payerIban: string;
  payerUsername: string;
  payerFullName: string;
  payeeIban: string;
  payeeUsername: string;
  payeeFullName: string;
}

// --- Execution types ---

export interface MoneyTransferRequest {
  sourceIban: string;
  targetIban: string;
  amount: number;
  description?: string;
}

export interface TransactionResult {
  transactionId: number;
  iban: string;
  type: string;
  amount: number;
  fee: number;
  updatedBalance: number;
  status: string;
  timestamp: string;
}

// --- Transaction detail (single transaction view) ---

export interface PartyInfo {
  firstName: string;
  lastName: string;
  iban: string;
}

export interface TransactionDetail {
  id: string;
  amount: number;
  date: string | Date;
  cause: string;
  sender: PartyInfo;
  recipient: PartyInfo;
}

// --- Mapped UI type (used by dashboard, history, account-details) ---

export interface Transaction {
  id: number;
  title: string;
  category: 'Income' | 'Expenses' | 'Investments';
  date: string;
  tags: string;
  amount: number;
  icon: string;
  incoming: boolean;
  status?: string;
}

// --- Transfer form (multi-step wizard state) ---

export interface TransferFormData {
  sourceAccountId: number;
  sourceIban: string;
  sourceLabel: string;
  sourceBalance: number;
  isInternalTransfer: boolean;
  recipientName: string;
  recipientIban: string;
  amount: number | null;
  reason: string;
}
