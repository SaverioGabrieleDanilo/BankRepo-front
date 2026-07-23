import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import {TransferStateService} from "./services/transfer-state.service";

// features/transfer/transfer.component.ts
@Component({
  selector: 'app-transfer-page',
  standalone: true,
  imports: [RouterOutlet],
  providers: [TransferStateService], // Provide the service only to this component and its children
  // The service is created when this page loads
  // and shared automatically with the 3 child steps
  template: `
    <div class="wizard-container">
      <!-- A visual step bar could go here -->

      <!-- Angular will inject the data/summary/success components here -->
      <router-outlet></router-outlet>
    </div>
  `
})
export class TransferPage {}