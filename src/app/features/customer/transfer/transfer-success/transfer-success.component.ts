import { Component, ElementRef, ViewChild, AfterViewInit, HostListener, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common'; // Includes DatePipe and DecimalPipe
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Router } from '@angular/router';
import { TransactionService } from '../../../../core/transaction/services/transaction.service';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-transfer-success',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './transfer-success.component.html',
  styleUrls: ['./transfer-success.component.scss']
})
export class TransferSuccessPage implements AfterViewInit {
  // --- INJECTIONS ---
  private router = inject(Router);
  private transactionService = inject(TransactionService);
  private translate = inject(TranslateService);

  @ViewChild('confettiCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  
  // Visual state
  isCopied = signal<boolean>(false);

  // --- DYNAMIC TRANSACTION DATA ---
  // Replace static data with a computed based on the service state
  transactionData = computed(() => {
    const data = this.transactionService.transferData();

    // Fallback in case the data is missing
    if (!data) return null;

    return {
      amount: data.amount,
      date: new Date(), // Current execution date
      reference: 'TRX-' + Math.random().toString(36).substring(2, 10).toUpperCase(),
      recipientName: data.recipientName,
      recipientIban: data.recipientIban || this.translate.instant('transfer.summary.internalAccount'),
      sourceAccount: data.sourceLabel,
      type: this.translate.instant(data.isInternalTransfer ? 'transfer.types.internal' : 'transfer.types.instant'),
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
    const data = this.transactionData();
    if (!data) return;

    const doc = new jsPDF();
    const t = (key: string) => this.translate.instant('transfer.success.' + key);

    doc.setFontSize(18);
    doc.text(t('title'), 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(
      `${this.translate.instant('transactionHistory.pdf.generatedOn')} ${new Date().toLocaleDateString('en-GB')}`,
      14,
      27,
    );

    doc.setDrawColor(220);
    doc.line(14, 32, 196, 32);

    doc.setFontSize(12);
    doc.setTextColor(20);
    doc.text(
      `${t('totalAmount')}: ${(data.amount ?? 0).toLocaleString('en-GB', { style: 'currency', currency: 'EUR' })}`,
      14,
      42,
    );

    doc.setFontSize(10);
    doc.text(
      `${t('executed')}: ${data.date.toLocaleDateString('en-GB')} ${data.date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`,
      14,
      49,
    );

    autoTable(doc, {
      startY: 58,
      theme: 'plain',
      styles: { fontSize: 10, cellPadding: 3 },
      columnStyles: { 0: { fontStyle: 'bold', textColor: [100, 100, 100], cellWidth: 60 } },
      body: [
        [t('referenceCode'), data.reference],
        [t('beneficiary'), data.recipientName],
        [t('beneficiaryIban'), data.recipientIban],
        [t('debitAccount'), data.sourceAccount],
        [t('type'), data.type],
        [t('reason'), data.reason || '-'],
      ],
    });

    doc.save(`receipt-${data.reference}.pdf`);
  }

  goToDashboard() {
    // 1. Clear the transfer data for security and for future transfers
    this.transactionService.clearTransferData();

    // 2. Actually navigate to the dashboard
    this.router.navigate(['/dashboard']);
    console.log('Navigating to Dashboard and clearing transfer data');
  }

  // --- CONFETTI LOGIC (Micro-Interaction) ---
  // Kept exactly as-is: it's written very well.

  private ctx: CanvasRenderingContext2D | null = null;
  private particles: any[] = [];
  private animationFrameId: number = 0;

  ngAfterViewInit() {
    if (this.canvasRef) {
      const canvas = this.canvasRef.nativeElement;
      this.ctx = canvas.getContext('2d');
      this.resizeCanvas();
      
      // Start the animation with a slight delay for smoothness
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

    // Stop the loop once all particles have faded out
    if (activeParticles) {
      this.animationFrameId = requestAnimationFrame(this.animateConfetti);
    }
  }
}