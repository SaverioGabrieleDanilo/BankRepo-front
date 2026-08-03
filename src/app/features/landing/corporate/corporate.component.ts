import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FeatureCardComponent } from '../feature-card/feature-card.component';

@Component({
  selector: 'app-corporate',
  standalone: true,
  imports: [RouterLink, FeatureCardComponent],
  templateUrl: './corporate.component.html',
  styleUrls: ['./corporate.component.scss'],
})
export class Corporate {}
