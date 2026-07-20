import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { LogoutButtonComponent } from '../../shared/components/logout-button/logout-button.component';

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
  title = signal<string>('Nexus Bank');
  showNotifications = signal<boolean>(false);
  isNotificationOpen = signal<boolean>(false);
  showBackBtn = signal<boolean>(false);

  // All'interno della classe AppHeaderComponent:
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

        // 1. Aggiorna Titolo in base alla rotta
        this.updateHeaderState(url);

        // 2. Mostra notifiche solo in dashboard
        this.showNotifications.set(url.includes('/dashboard'));

        // Logica per Back Button
        // Mostra la freccia se siamo in 'transfer' o 'account-detail', ecc.
        this.showBackBtn.set(url.includes('/transfer') || url.includes('/account-detail'));

        // Logica Titolo
        this.updateHeaderState(url);
      });
  }

  onBack(): void {
    // Naviga indietro nella cronologia del browser
    window.history.back();
  }

  private updateHeaderState(url: string) {
    this.showNotifications.set(url === '/dashboard');

    if (url.includes('/transfer')) this.title.set('Transfer');
    else if (url.includes('/account-details')) this.title.set('Dettagli conto');
    else this.title.set('Ginseng Bank');
  }
}
