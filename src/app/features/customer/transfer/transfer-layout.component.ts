import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";

@Component({
  selector: 'app-transfer-page',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <div class="wizard-container">
      <router-outlet></router-outlet>
    </div>
  `
})
export class TransferPage {}
