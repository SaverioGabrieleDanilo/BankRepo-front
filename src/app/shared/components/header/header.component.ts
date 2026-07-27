import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { LogoutButtonComponent } from '../logout-button/logout-button.component';
import { KeycloakService } from '../../../core/auth/keycloak.service';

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
  showSearch = signal<boolean>(false);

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
    { id: 1, message: 'Transfer received from Mario Rossi', time: '10 min ago', isRead: false },
    { id: 2, message: 'Monthly limit reached at 80%', time: '2 hours ago', isRead: false },
    {
      id: 3,
      message: 'New sign-in from an unknown device',
      time: '1 day ago',
      isRead: true,
    },
  ]);

  constructor(private router: Router) {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        const url = event.urlAfterRedirects;
        // Centralize state updates here
        this.updateHeaderState(url);
      });
  }

  onBack(): void {
    // Natively handles the two different entry points by going back to the previous page
    window.history.back();
  }

  private updateHeaderState(url: string) {
    // 1. Show notifications only if we're exactly on the dashboard
    const isDashboard = url.includes('/dashboard');
    this.showNotifications.set(isDashboard);
    if (!isDashboard) {
      this.isNotificationOpen.set(false); // Close the dropdown on page change
    }

    // 2. Show the Back button if we're in transfer, account-detail, or transaction details
    const isTransactionDetail = url.includes('/transactions') && url.includes('/details');
    this.showBackBtn.set(
      url.includes('/transfer') || url.includes('/accounts/history') || isTransactionDetail,
    );

    // 3. Show search only on the contacts page
    this.showSearch.set(url.includes('/customer/contacts'));

    // 4. Dynamic title update
    if (url.includes('/transfer')) {
      this.title.set('Transfer');
    } else if (url.includes('/accounts/history')) {
      this.title.set('Transactions');
    } else if (url.includes('/accounts')) {
      this.title.set('Account details');
    } else if (isTransactionDetail) {
      this.title.set('Transaction details');
    } else {
      this.title.set('Nexus Bank'); // Default title (e.g. Dashboard)
    }
  }
}
