export type TransactionType = 'VERSAMENTO' | 'PRELIEVO' | 'BONIFICO' | 'GIROCONTO';
export type TransactionStatus = 'ESEGUITA';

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
