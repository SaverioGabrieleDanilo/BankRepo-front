import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { UserService } from '../../../core/user/services/user.service';

// Interfaccia per i dati utente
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

  // Inizializziamo con valori vuoti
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
    // Al ritorno dal redirect di cambio password (kc_action=UPDATE_PASSWORD),
    // Keycloak aggiunge ?kc_action_status=... alla redirectUri originale.
    const params = new URLSearchParams(window.location.search);
    const status = params.get('kc_action_status');
    if (status === 'success' || status === 'cancelled' || status === 'error') {
      this.passwordChangeStatus.set(status);
      params.delete('kc_action_status');
      const query = params.toString();
      window.history.replaceState({}, '', window.location.pathname + (query ? `?${query}` : ''));
    }

    // 1. Leggiamo subito il valore corrente dal Signal di Keycloak, cosi'
    // il nome/email compaiono senza attendere la risposta del backend.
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

    // 2. Poi carichiamo dal nostro backend i campi che Keycloak non conosce
    // (stato conto, data di iscrizione), sovrascrivendo nome/cognome/email
    // con la fonte autoritativa del gestionale.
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

  // Gestione stato UI
  isHovering = signal<boolean>(false);

  // --- LOGICA DI NAVIGAZIONE E AZIONI ---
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