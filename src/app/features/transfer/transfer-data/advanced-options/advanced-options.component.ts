import { Component, signal, input, effect } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-advanced-options',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './advanced-options.component.html',
  styleUrls: ['./advanced-options.component.scss']
})
export class AdvancedOptionsComponent {
  // Input che riceve lo stato dal padre (isInternalTransfer)
  disabled = input<boolean>(false);

  showAdvanced = signal<boolean>(false);

  constructor() {
    // Se il trasferimento diventa un giroconto, chiudiamo il pannello in automatico
    effect(() => {
      if (this.disabled()) {
        this.showAdvanced.set(false);
      }
    });
  }

  toggleAdvanced() {
    // Se disabilitato, impediamo l'apertura
    if (this.disabled()) return;
    this.showAdvanced.update((current) => !current);
  }
}