import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-transfer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transfer.component.html',
  styleUrls: ['./transfer.component.scss']
})
export class TransferPage {
  // --- SIGNALS DI STATO ---
  isInternalTransfer = signal<boolean>(false);
  amount = signal<number>(0);
  isLimitExceeded = computed(() => this.amount() > 5000);
  showPreview = signal<boolean>(false);

  // Dati del destinatario (mappati tramite ngModel nell'HTML)
  recipientName = signal<string>('');
  sourceAccount = signal<string>('Nexus Current Account (**** 4432)');

  // --- LOGICA TOGGLE GIROCONTO ---
  toggleTransferMode(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.isInternalTransfer.set(input.checked);
    
    if (input.checked) {
      this.recipientName.set('Self-Transfer');
    } else {
      this.recipientName.set('');
    }
  }

  // --- LOGICA VALIDAZIONE LIMITI ---
  checkLimit(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.amount.set(parseFloat(input.value) || 0);
  }

  // --- LOGICA PREVIEW ---
  previewTransfer(): void {
    if (this.isLimitExceeded()) return;
    this.showPreview.set(true);
  }

  closeModal(): void {
    this.showPreview.set(false);
  }

  onBack(): void {
    window.history.back();
  }
}