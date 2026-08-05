import { Component, input } from '@angular/core';

@Component({
  selector: 'app-feature-card',
  standalone: true,
  templateUrl: './feature-card.component.html',
  styleUrls: ['./feature-card.component.scss']
})
export class FeatureCardComponent {
  iconName = input.required<string>();
  title = input.required<string>();
  description = input.required<string>();

  iconContainerClass = input<string>('bg-primary');

  bullets = input<string[]>([]);

  linkText = input<string>('');
  linkHref = input<string>('#');

  // Dark variant, used for cards on a primary background (e.g. Corporate section)
  dark = input<boolean>(false);
}
