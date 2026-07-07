import { Component } from "@angular/core";
import { RouterOutlet, RouterLink } from "@angular/router";
import { Header } from "../../components/header/header.component";
import { FeatureCardComponent } from "./feature-card/feature-card.component";
import { Mockup } from "./mockup/mockup.component";

@Component({
  selector: 'app-landing',
  imports: [Header, FeatureCardComponent, Mockup, RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.scss'
})

export class Landing{};