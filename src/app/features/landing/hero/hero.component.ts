import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Mockup } from '../mockup/mockup.component';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [Mockup, RouterLink],
  templateUrl: './hero.component.html',
  styleUrls: ['./hero.component.scss'],
})
export class Hero {}
