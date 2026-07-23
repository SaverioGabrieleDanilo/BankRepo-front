export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'BANK_TRANSFER' | 'INTERNAL_TRANSFER';
export type TransactionStatus = 'EXECUTED';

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
