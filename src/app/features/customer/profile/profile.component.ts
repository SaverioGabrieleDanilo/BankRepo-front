import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { UserService } from '../../../core/user/services/user.service';

interface UserProfile {
  name: string;
  surname: string;
  email: string;
  username: string;
  joinedDate: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'CLOSED';
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfilePage implements OnInit {
  private readonly keycloakService = inject(KeycloakService);
  private readonly userService = inject(UserService);
  private readonly translate = inject(TranslateService);

  user = signal<UserProfile>({
    name: '',
    surname: '',
    email: '',
    username: '',
    joinedDate: 'N.D.',
    status: 'ACTIVE'
  });

  isLoading = signal<boolean>(true);
  passwordChangeStatus = signal<'success' | 'cancelled' | 'error' | null>(null);

  ngOnInit(): void {
    // On return from the password-change redirect (kc_action=UPDATE_PASSWORD),
    // Keycloak appends ?kc_action_status=... to the original redirectUri.
    const params = new URLSearchParams(window.location.search);
    const status = params.get('kc_action_status');
    if (status === 'success' || status === 'cancelled' || status === 'error') {
      this.passwordChangeStatus.set(status);
      params.delete('kc_action_status');
      const query = params.toString();
      window.history.replaceState({}, '', window.location.pathname + (query ? `?${query}` : ''));
    }

    // 1. Read the current value from the Keycloak Signal right away, so
    // name/email show up without waiting for the backend response.
    const profile = this.keycloakService.userProfile();
    if (profile) {
      this.user.update(current => ({
        ...current,
        name: profile.firstName ?? '',
        surname: profile.lastName ?? '',
        email: profile.email ?? '',
        username: profile.username ?? ''
      }));
    } else {
      console.warn('Il profilo utente non è ancora disponibile nel KeycloakService.');
    }

    // 2. Then load from our backend the fields Keycloak doesn't know about
    // (account status, join date), overwriting name/surname/email with the
    // authoritative source from the back-office system.
    this.userService.getMe().subscribe({
      next: (me) => {
        this.user.set({
          name: me.firstName,
          surname: me.lastName,
          email: me.email,
          username: me.username,
          joinedDate: new Date(me.createdAt).toLocaleDateString('it-IT'),
          status: me.status,
        });
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Impossibile caricare il profilo dal backend:', err);
        this.isLoading.set(false);
      },
    });
  }

  isHovering = signal<boolean>(false);

  onHome(): void {
    window.location.href = '/dashboard';
  }

  editProfile(): void {
    console.log('Navigazione verso edit profile...');
  }

  viewDocuments(): void {
    console.log('Apertura documenti...');
  }

  handleLogout(): void {
    const confirmLogout = confirm(this.translate.instant('profile.confirmLogout'));
    if (confirmLogout) {
      this.keycloakService.logout();
    }
  }

  navigateToSecurity(section: string): void {
    if (section === 'password') {
      this.keycloakService.changePassword();
      return;
    }
    console.log(`Navigazione verso la sezione: ${section}`);
  }
}