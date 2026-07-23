// Mirrors the backend's TransactionResponse: it doesn't expose an "incoming"
// flag or direct payer/payee, it must be derived client-side from type + fee (see
// TransferService.sortAndMapTransactions).
export interface ApiTransaction {
  transactionId: number;
  iban: string;
  type: string;
  amount: number;
  fee: number | null;
  status: string;
  timestamp: string;
}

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

export interface TransferFormData {
  source: string;              // E.g. "Conto Corrente Premium"
  sourceIban: string;          // The sender's real IBAN
  isInternalTransfer: boolean; // Internal transfer vs external transfer
  recipientName: string;
  recipientIban: string;
  amount: number | null;
  reason: string;
}