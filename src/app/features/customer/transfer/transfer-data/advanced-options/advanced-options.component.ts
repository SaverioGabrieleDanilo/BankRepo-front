import { Component, signal, input, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-advanced-options',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './advanced-options.component.html',
  styleUrls: ['./advanced-options.component.scss']
})
export class AdvancedOptionsComponent {
  // Input that receives state from the parent (isInternalTransfer)
  disabled = input<boolean>(false);

  showAdvanced = signal<boolean>(false);

  constructor() {
    // If the transfer becomes an internal transfer, close the panel automatically
    effect(() => {
      if (this.disabled()) {
        this.showAdvanced.set(false);
      }
    });
  }

  toggleAdvanced() {
    // If disabled, prevent opening
    if (this.disabled()) return;
    this.showAdvanced.update((current) => !current);
  }
}