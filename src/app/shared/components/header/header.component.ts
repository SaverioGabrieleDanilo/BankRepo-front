import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';
import { LogoutButtonComponent } from '../logout-button/logout-button.component';
import { LanguageSwitcherComponent } from '../language-switcher/language-switcher.component';
import { KeycloakService } from '../../../core/auth/keycloak.service';

interface Notification {
  id: number;
  messageKey: string;
  messageParams?: Record<string, string | number>;
  timeKey: string;
  timeParams?: Record<string, string | number>;
  isRead: boolean;
}

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, LogoutButtonComponent, LanguageSwitcherComponent, TranslatePipe],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class Header {
  protected keycloakService = inject(KeycloakService);

  title = signal<string>('header.titles.default');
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

  // No notifications endpoint exists on the backend: this is static
  // placeholder data rather than something fetched from the server.
  notifications = signal<Notification[]>([
    {
      id: 1,
      messageKey: 'header.notifications.items.transferReceived',
      messageParams: { name: 'Mario Rossi' },
      timeKey: 'header.notifications.time.minutesAgo',
      timeParams: { count: 10 },
      isRead: false,
    },
    {
      id: 2,
      messageKey: 'header.notifications.items.limitReached',
      messageParams: { percent: 80 },
      timeKey: 'header.notifications.time.hoursAgo',
      timeParams: { count: 2 },
      isRead: false,
    },
    {
      id: 3,
      messageKey: 'header.notifications.items.newSignIn',
      timeKey: 'header.notifications.time.daysAgo',
      timeParams: { count: 1 },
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
      this.title.set('header.titles.transfer');
    } else if (url.includes('/accounts/history')) {
      this.title.set('header.titles.transactions');
    } else if (url.includes('/accounts')) {
      this.title.set('header.titles.accountDetails');
    } else if (isTransactionDetail) {
      this.title.set('header.titles.transactionDetails');
    } else {
      this.title.set('header.titles.default'); // Default title (e.g. Dashboard)
    }
  }
}
