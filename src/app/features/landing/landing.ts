import { Component, ElementRef, signal, ViewChild } from "@angular/core";
import { RouterLink } from "@angular/router";
import { FeatureCardComponent } from "./feature-card/feature-card.component";
import { Mockup } from "./mockup/mockup.component";

@Component({
  selector: 'app-landing',
  imports: [FeatureCardComponent, Mockup, RouterLink],
  templateUrl: './landing.html',
  styleUrls: ['./landing.scss']
})
export class Landing {
  isMobileNavOpen = signal(false);

  @ViewChild('testimonialsTrack') private testimonialsTrack?: ElementRef<HTMLDivElement>;

  toggleMobileNav(): void {
    this.isMobileNavOpen.update((open) => !open);
  }

  scrollTestimonials(direction: 1 | -1): void {
    const track = this.testimonialsTrack?.nativeElement;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth, behavior: 'smooth' });
  }
}
