import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { LogoutButtonComponent } from '../../shared/components/logout-button/logout-button.component';
import { KeycloakService } from '../../core/auth/keycloak.service';

interface Notification {
  id: number;
  message: string;
  time: string;
  isRead: boolean;
}

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, LogoutButtonComponent],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class Header {
  protected keycloakService = inject(KeycloakService);

  title = signal<string>('Nexus Bank');
  showNotifications = signal<boolean>(false);
  isNotificationOpen = signal<boolean>(false);
  showBackBtn = signal<boolean>(false);

  userDisplayName = computed(() => {
    const user = this.keycloakService.userProfile();
    if (!user) return '';
    return [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username || '';
  });

  userInitials = computed(() => {
    const user = this.keycloakService.userProfile();
    if (!user) return '';
    const first = user.firstName?.[0] ?? user.username?.[0] ?? '';
    const last = user.lastName?.[0] ?? '';
    return (first + last).toUpperCase();
  });

  notifications = signal<Notification[]>([
    { id: 1, message: 'Bonifico ricevuto da Mario Rossi', time: '10 min fa', isRead: false },
    { id: 2, message: 'Limite mensile raggiunto al 80%', time: '2 ore fa', isRead: false },
    {
      id: 3,
      message: 'Nuovo accesso da dispositivo sconosciuto',
      time: '1 giorno fa',
      isRead: true,
    },
  ]);

  constructor(private router: Router) {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        const url = event.urlAfterRedirects;
        // Centralizziamo l'aggiornamento dello stato qui
        this.updateHeaderState(url);
      });
  }

  onBack(): void {
    // Gestisce nativamente i due punti di ingresso diversi tornando alla pagina precedente
    window.history.back();
  }

  private updateHeaderState(url: string) {
    // 1. Mostra notifiche solo se siamo esattamente in dashboard
    const isDashboard = url.includes('/dashboard');
    this.showNotifications.set(isDashboard);
    if (!isDashboard) {
      this.isNotificationOpen.set(false); // Chiude la tendina se cambi pagina
    }

    // 2. Mostra il pulsante Back se siamo in transfer, account-detail o nei dettagli transazione
    const isTransactionDetail = url.includes('/transactions') && url.includes('/details');
    this.showBackBtn.set(
      url.includes('/transfer') || url.includes('/accounts/history') || isTransactionDetail,
    );

    // 3. Aggiornamento dinamico del titolo
    if (url.includes('/transfer')) {
      this.title.set('Transfer');
    } else if (url.includes('/accounts/history')) {
      this.title.set('Movimenti');
    } else if (url.includes('/accounts')) {
      this.title.set('Dettagli conto');
    } else if (isTransactionDetail) {
      this.title.set('Dettagli transazione');
    } else {
      this.title.set('Nexus Bank'); // Titolo di default (es. Dashboard)
    }
  }
}
