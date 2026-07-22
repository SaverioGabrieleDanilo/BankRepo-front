// Rispecchia TransactionResponse del backend: non espone un flag "incoming" o
// payer/payee diretto, va derivato lato client da type + fee (vedi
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
  category: 'Entrate' | 'Uscite' | 'Investimenti';
  date: string;
  tags: string;
  amount: number;
  icon: string;
  incoming: boolean;
  status?: string;
}

export interface TransferFormData {
  source: string;              // Es. "Conto Corrente Premium"
  sourceIban: string;          // L'IBAN reale del mittente
  isInternalTransfer: boolean; // Giroconto vs Bonifico esterno
  recipientName: string;
  recipientIban: string;
  amount: number | null;
  reason: string;
}