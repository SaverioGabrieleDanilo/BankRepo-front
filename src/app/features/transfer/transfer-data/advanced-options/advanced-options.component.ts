import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-advanced-options',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './advanced-options.component.html',
  styleUrls: ['./advanced-options.component.scss']
})
export class AdvancedOptionsComponent {
  // Stato locale per gestire l'apertura/chiusura del pannello
  showAdvanced = signal<boolean>(false);

  toggleAdvanced() {
    this.showAdvanced.update((current) => !current);
  }
}