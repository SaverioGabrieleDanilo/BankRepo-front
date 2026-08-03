import { Component, ElementRef, ViewChild } from '@angular/core';

@Component({
  selector: 'app-testimonials',
  standalone: true,
  templateUrl: './testimonials.component.html',
  styleUrls: ['./testimonials.component.scss'],
})
export class Testimonials {
  @ViewChild('testimonialsTrack') private testimonialsTrack?: ElementRef<HTMLDivElement>;

  scrollTestimonials(direction: 1 | -1): void {
    const track = this.testimonialsTrack?.nativeElement;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth, behavior: 'smooth' });
  }
}
