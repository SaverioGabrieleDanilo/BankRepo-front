import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing-bottom-nav',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './landing-bottom-nav.component.html',
  styleUrls: ['./landing-bottom-nav.component.scss'],
})
export class LandingBottomNav {}
