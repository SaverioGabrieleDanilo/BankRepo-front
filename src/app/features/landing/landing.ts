import { Component } from "@angular/core";
import { Badges } from "./badges/badges.component";
import { Borderless } from "./borderless/borderless.component";
import { CompleteAnywhere } from "./complete-anywhere/complete-anywhere.component";
import { Corporate } from "./corporate/corporate.component";
import { Faq } from "./faq/faq.component";
import { FeaturesSection } from "./features-section/features-section.component";
import { FinalCta } from "./final-cta/final-cta.component";
import { Hero } from "./hero/hero.component";
import { LandingBottomNav } from "./landing-bottom-nav/landing-bottom-nav.component";
import { LandingFooter } from "./landing-footer/landing-footer.component";
import { LandingNav } from "./landing-nav/landing-nav.component";
import { Testimonials } from "./testimonials/testimonials.component";
import { TrustSignals } from "./trust-signals/trust-signals.component";

@Component({
  selector: 'app-landing',
  imports: [
    LandingNav,
    Hero,
    TrustSignals,
    FeaturesSection,
    Badges,
    Corporate,
    CompleteAnywhere,
    Borderless,
    Testimonials,
    Faq,
    FinalCta,
    LandingFooter,
    LandingBottomNav,
  ],
  templateUrl: './landing.html',
  styleUrls: ['./landing.scss']
})
export class Landing {}
