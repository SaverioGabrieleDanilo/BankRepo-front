export interface ApiTransaction {
  transactionId: number;
  iban: string;
  type: string;
  amount: number;
  fee: number;
  status: string;
  timestamp: string;
  incoming: boolean;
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