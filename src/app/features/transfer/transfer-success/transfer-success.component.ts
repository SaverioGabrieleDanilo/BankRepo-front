import { Component, ElementRef, ViewChild, AfterViewInit, HostListener, signal, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-transfer-success',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './transfer-success.component.html',
  styleUrls: ['./transfer-success.component.scss']
})
export class TransferSuccessPage implements AfterViewInit {
  private router = inject(Router);

  @ViewChild('confettiCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  
  // Stato visivo
  isCopied = signal<boolean>(false);

  // Dati della transazione (simulati per la schermata di successo)
  transactionData = signal({
    amount: 1251.50,
    date: new Date(),
    reference: 'TRX-98234710',
    recipientName: 'Mario Rossi Engineering S.r.l.',
    recipientIban: 'IT60 X 0306 9123 4567 8901 2345 6',
    sourceAccount: 'Nexus Current Account (**** 4432)',
    type: 'Bonifico Istantaneo',
    reason: 'Fattura n. 45/2024 - Servizi Cloud'
  });

  // --- LOGICA UTENTE ---

  copyReference() {
    const textToCopy = this.transactionData().reference;
    navigator.clipboard.writeText(textToCopy).then(() => {
      this.isCopied.set(true);
      setTimeout(() => this.isCopied.set(false), 2000);
    });
  }

  downloadReceipt() {
    console.log('Avvio download PDF...');
    // Logica scaricamento ricevuta
  }

  goToDashboard() {
    // Naviga alla home
    // this.router.navigate(['/dashboard']);
    console.log('Navigo alla Dashboard');
  }

  // --- LOGICA CONFETTI (Micro-Interazione) ---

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