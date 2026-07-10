import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import {TransferStateService} from "./services/transfer-state.service";

// features/transfer/transfer.component.ts
@Component({
  selector: 'app-transfer-page',
  standalone: true,
  imports: [RouterOutlet],
  providers: [TransferStateService], // Forniamo il servizio solo a questo componente e ai suoi figli
  // Il servizio viene creato quando si carica questa pagina
  // e condiviso automaticamente con i 3 step figli
  template: `
    <div class="wizard-container">
      <!-- Qui potresti mettere una barra di step visiva -->
      
      <!-- Qui Angular inietterà i componenti dati/riepilogo/eseguito -->
      <router-outlet></router-outlet> 
    </div>
  `
})
export class TransferPage {}