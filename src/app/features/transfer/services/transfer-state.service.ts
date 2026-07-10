import { Injectable, signal } from '@angular/core';

export interface TransferData {
  source: string;
  isInternalTransfer: boolean;
  recipientName: string;
  recipientIban: string;
  amount: number | null;
  reason: string;
}

@Injectable()
export class TransferStateService {
  readonly transferData = signal<TransferData | null>(null);

  setTransferData(data: TransferData) {
    this.transferData.set(data);
  }

  clearData() {
    this.transferData.set(null);
  }
}