import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { KeycloakService } from '../../core/auth/keycloak.service';

// Interfaccia per i dati utente
interface UserProfile {
  name: string;
  surname: string;
  email: string;
  username: string;
  joinedDate: string;
  status: 'ATTIVO' | 'SOSPESO';
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfilePage implements OnInit {
  private readonly keycloakService = inject(KeycloakService);

  // Inizializziamo con valori vuoti
  user = signal<UserProfile>({
    name: '',
    surname: '',
    email: '',
    username: '',
    joinedDate: 'N.D.', 
    status: 'ATTIVO'
  });

  ngOnInit(): void {
    // 1. Leggiamo il valore corrente dal Signal del servizio (con le parentesi!)
    const profile = this.keycloakService.userProfile();

    // 2. Se esiste un profilo, aggiorniamo il nostro signal locale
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
    const confirmLogout = confirm('Sei sicuro di voler effettuare il logout?');
    if (confirmLogout) {
      this.keycloakService.logout();
    }
  }

  navigateToSecurity(section: string): void {
    console.log(`Navigazione verso la sezione: ${section}`);
  }


  // // Creiamo un getter che il template può leggere
  // get userProfile() {
  //   return this.keycloakService.userProfile();
  // }
}