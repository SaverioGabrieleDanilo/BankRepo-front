import { Injectable, signal } from '@angular/core';

export interface TransferData {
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

@Injectable({
  providedIn: 'root'
})
export class TransferStateService {
  readonly transferData = signal<TransferData | null>(null);

  setTransferData(data: TransferData) {
    this.transferData.set(data);
  }

  clearData() {
    this.transferData.set(null);
  }
}
