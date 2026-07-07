import { Component, input } from '@angular/core';

@Component({
  selector: 'app-feature-card',
  standalone: true,
  templateUrl: './feature-card.component.html',
  styleUrls: ['./feature-card.component.scss']
})
export class FeatureCardComponent {
  // Definizione degli input tramite Signals (Obbligatori per il rendering della card)
  iconName = input.required<string>();
  title = input.required<string>();
  description = input.required<string>();
  
  // Input opzionale con un valore di default
  iconContainerClass = input<string>('bg-primary');
}