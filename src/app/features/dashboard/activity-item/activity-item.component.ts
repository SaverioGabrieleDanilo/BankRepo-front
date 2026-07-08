import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

//interfaccia dummy da aggiornare
export interface Activity {
  name: string;
  date: string;
  amount: number;
  icon: string; // Es: 'shopping_bag', 'restaurant'
  isIncoming: boolean; // Per gestire il colore (verde vs nero)
}
@Component({
  selector: 'app-activity-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activity-item.component.html',
  styleUrl: './activity-item.component.scss',
})
export class ActivityItem {
  activity = input.required<Activity>();
}
