import { TransactionType } from '../../core/transaction/models/transaction.model';

const TRANSACTION_TYPE_ICONS: Record<TransactionType, string> = {
  DEPOSIT: 'add_circle',
  WITHDRAWAL: 'remove_circle',
  BANK_TRANSFER: 'send',
  INTERNAL_TRANSFER: 'swap_horiz',
};

const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  DEPOSIT: 'admin.shared.txnType.deposit',
  WITHDRAWAL: 'admin.shared.txnType.withdrawal',
  BANK_TRANSFER: 'admin.shared.txnType.transfer',
  INTERNAL_TRANSFER: 'admin.shared.txnType.internalTransfer',
};

export function transactionTypeIcon(type: string): string {
  return TRANSACTION_TYPE_ICONS[type as TransactionType] ?? 'sync_alt';
}

export function transactionTypeLabel(type: TransactionType): string {
  return TRANSACTION_TYPE_LABELS[type];
}
