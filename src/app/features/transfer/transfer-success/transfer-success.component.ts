import { Component, ElementRef, ViewChild, AfterViewInit, HostListener, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common'; // Include DatePipe e DecimalPipe
import { Router } from '@angular/router';
import { TransferStateService } from '../services/transfer-state.service';

@Component({
  selector: 'app-transfer-success',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './transfer-success.component.html',
  styleUrls: ['./transfer-success.component.scss']
})
export class TransferSuccessPage implements AfterViewInit {
  // --- INJECTIONS ---
  private router = inject(Router);
  private transferState = inject(TransferStateService); // Iniettiamo il service condiviso

  @ViewChild('confettiCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  
  // Visual state
  isCopied = signal<boolean>(false);

  // --- DATI DINAMICI DELLA TRANSAZIONE ---
  // Sostituiamo i dati statici con un computed basato sullo stato del servizio
  transactionData = computed(() => {
    const data = this.transferState.transferData();
    
    // Fallback nel caso in cui i dati non ci siano
    if (!data) return null; 

    return {
      amount: data.amount,
      date: new Date(), // Data di esecuzione attuale
      reference: 'TRX-' + Math.random().toString(36).substring(2, 10).toUpperCase(),
      recipientName: data.recipientName,
      recipientIban: data.recipientIban || 'Internal Account',
      sourceAccount: data.sourceLabel,
      type: data.isInternalTransfer ? 'Internal Transfer' : 'Instant Transfer',
      reason: data.reason
    };
  });

  // --- USER LOGIC ---

  copyReference() {
    const data = this.transactionData();
    if (!data) return;

    const textToCopy = data.reference;
    navigator.clipboard.writeText(textToCopy).then(() => {
      this.isCopied.set(true);
      setTimeout(() => this.isCopied.set(false), 2000);
    });
  }

  downloadReceipt() {
    console.log('Avvio download PDF per:', this.transactionData()?.reference);
    // Logica scaricamento ricevuta
  }

  goToDashboard() {
    // 1. Puliamo i dati del bonifico per sicurezza e per i bonifici futuri
    this.transferState.clearData();
    
    // 2. Navighiamo effettivamente alla dashboard
    this.router.navigate(['/dashboard']);
    console.log('Navigo alla Dashboard e cancello i dati del bonifico');
  }

  // --- CONFETTI LOGIC (Micro-Interaction) ---
  // Mantenuta esattamente identica: è scritta molto bene.

  private ctx: CanvasRenderingContext2D | null = null;
  private particles: any[] = [];
  private animationFrameId: number = 0;

  ngAfterViewInit() {
    if (this.canvasRef) {
      const canvas = this.canvasRef.nativeElement;
      this.ctx = canvas.getContext('2d');
      this.resizeCanvas();
      
      // Avvia l'animazione con un leggero ritardo per fluidità
      setTimeout(() => {
        this.createConfetti();
        this.animateConfetti();
      }, 300);
    }
  }

  @HostListener('window:resize')
  resizeCanvas() {
    if (this.canvasRef) {
      const canvas = this.canvasRef.nativeElement;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
  }

  private createConfetti() {
    const canvas = this.canvasRef.nativeElement;
    this.particles = [];
    for (let i = 0; i < 50; i++) {
      this.particles.push({
        x: canvas.width / 2,
        y: canvas.height / 3,
        size: Math.random() * 8 + 4,
        speedX: Math.random() * 10 - 5,
        speedY: Math.random() * -15 - 5,
        gravity: 0.5,
        color: `hsl(${Math.random() * 360}, 70%, 60%)`,
        opacity: 1
      });
    }
  }

  private animateConfetti = () => {
    if (!this.ctx || !this.canvasRef) return;
    
    const canvas = this.canvasRef.nativeElement;
    this.ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    let activeParticles = false;

    for (let i = 0; i < this.particles.length; i++) {
      let p = this.particles[i];
      p.speedY += p.gravity;
      p.x += p.speedX;
      p.y += p.speedY;
      p.opacity -= 0.01;

      if (p.opacity > 0) {
        activeParticles = true;
        this.ctx.globalAlpha = p.opacity;
        this.ctx.fillStyle = p.color;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    // Ferma il loop quando tutte le particelle sono svanite
    if (activeParticles) {
      this.animationFrameId = requestAnimationFrame(this.animateConfetti);
    }
  }
}