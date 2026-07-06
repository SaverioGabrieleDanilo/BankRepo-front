import { Component } from "@angular/core";
import { RouterOutlet, RouterLink } from "@angular/router";
import { Header } from "../../layout/header/header.component";
import { FeatureCardComponent } from "../../layout/feature-card/feature-card.component";
import { Mockup } from "../../layout/mockup/mockup.component";

@Component({
  selector: 'app-landing',
  imports: [Header, FeatureCardComponent, Mockup, RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.scss'
})

export class Landing{};