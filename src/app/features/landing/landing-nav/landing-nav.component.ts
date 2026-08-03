import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing-nav',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './landing-nav.component.html',
  styleUrls: ['./landing-nav.component.scss'],
})
export class LandingNav {
  isMobileNavOpen = signal(false);

  toggleMobileNav(): void {
    this.isMobileNavOpen.update((open) => !open);
  }
}
