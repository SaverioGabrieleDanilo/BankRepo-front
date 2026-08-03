import { Component } from '@angular/core';
import { FeatureCardComponent } from '../feature-card/feature-card.component';

@Component({
  selector: 'app-features-section',
  standalone: true,
  imports: [FeatureCardComponent],
  templateUrl: './features-section.component.html',
  styleUrls: ['./features-section.component.scss'],
})
export class FeaturesSection {}
