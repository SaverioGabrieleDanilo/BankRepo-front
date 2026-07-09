import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router } from '@angular/router';

export interface TransferPayload {
  source: string;
  isGiroconto: boolean;
  recipientName: string;
  recipientIban: string;
  amount: number | null;
  reason: string;
}

@Component({
    selector: 'app-transfer-summary',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './transfer-summary.component.html',
    styleUrl: './transfer-summary.component.scss'
})


export class TransferSummaryPage implements OnInit {
  // Dipendenze iniettate con il nuovo pattern di Angular
  private router = inject(Router);
  private location = inject(Location);

  // Stato gestito con Signal.
  // Inserisco dei dati "mock" di default (gli stessi del tuo HTML statico) 
  // in modo che la pagina non si rompa se ricarichi la pagina direttamente.
  transferData = signal<TransferPayload>({
    source: 'Nexus Current Account',
    isGiroconto: false,
    recipientName: 'Mario Rossi Engineering S.r.l.',
    recipientIban: 'IT60 X 0306 9123 4567 8901 2345 6',
    amount: 1250.00,
    reason: 'Fattura n. 45/2024 - Servizi Cloud'
  });

  // Altre info che di solito calcola il backend o si scelgono nelle opzioni avanzate
  fee = signal<number>(1.50);
  transferType = signal<string>('Istantaneo');
  executionDate = signal<Date>(new Date());

  ngOnInit() {
    // Quando il componente viene inizializzato, recuperiamo i dati 
    // passati dal router nel componente precedente (se presenti)
    const state = history.state as { data?: TransferPayload };
    
    if (state && state.data) {
      this.transferData.set(state.data);
    }
  }

  // Azione: Conferma e Invia
  confirmTransfer() {
    console.log('Bonifico in invio...', this.transferData());
    
    // 1. Qui implementerai la chiamata API al tuo servizio
    // this.transferService.execute(this.transferData()).subscribe(...)
    
    // 2. Navigazione alla pagina di successo
    alert('Bonifico eseguito con successo!');
    // this.router.navigate(['/transfer-success']);
  }

  // Azione: Modifica Dati
  goBack() {
    console.log('Ritorno al form di inserimento');
    
    // Usa Location.back() per tornare semplicemente indietro,
    // in modo che il form mantenga i dati inseriti (il browser li salva nello state)
    this.location.back();
    
    // In alternativa puoi usare il router:
    // this.router.navigate(['/transfer']);
  }
}