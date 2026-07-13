import { Component, inject, signal } from '@angular/core';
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
export class ProfilePage {
  private readonly keycloakService = inject(KeycloakService);

  // --- SIGNALS DI STATO ---
  // Carichiamo i dati utente (in un'app reale arriverebbero da un Service tramite API)
  user = signal<UserProfile>({
    name: 'Marco',
    surname: 'Rossi',
    email: 'marco.rossi@nexus-bank.com',
    username: '@marcorossi88',
    joinedDate: '12 Maggio 2021',
    status: 'ATTIVO'
  });

  // Gestione stato UI
  isHovering = signal<boolean>(false);

  // --- LOGICA DI NAVIGAZIONE E AZIONI ---
  onHome(): void {
    window.location.href = '/dashboard'; // Oppure router.navigate(['/dashboard'])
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

  // Esempio di gestione interazione sicurezza
  navigateToSecurity(section: string): void {
    console.log(`Navigazione verso la sezione: ${section}`);
  }
}