// app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  // 1. Reindirizzamento automatico alla pagina di login se il path è vuoto
  { 
    path: '', 
    redirectTo: 'landing', 
    pathMatch: 'full' 
  },

  { 
    path: 'landing', 
    loadComponent: () => import('./pages/landing/landing').then(m => m.Landing),
    title: 'Benvenuto - Mia Applicazione'
  },

  // 2. Rotta per la pagina di Login (Lazy Loaded)
  { 
    path: 'login', 
    loadComponent: () => import('./pages/login/login.component').then(m => m.Login),
    title: 'Login - Mia Applicazione' // Imposta automaticamente il tag <title> del browser
  },

  { 
    path: 'register', 
    loadComponent: () => import('./pages/register/register.component').then(m => m.RegistrationComponent),
    title: 'Register - Mia Applicazione' // Imposta automaticamente il tag <title> del browser
  },
  { 
    path: 'dashboard', 
    loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent),
    title: 'Register - Mia Applicazione' // Imposta automaticamente il tag <title> del browser
  },
  
//   // 3. Esempio di rotta protetta da mostrare dopo il login
//   { 
//     path: 'dashboard', 
//     loadComponent: () => import('./dashboard/dashboard.component').then(m => m.DashboardComponent),
//     title: 'Dashboard'
//   },

//   // 4. Wildcard route: Gestione dell'errore 404 (Pagina non trovata)
//   { 
//     path: '**', 
//     loadComponent: () => import('./shared/not-found/not-found.component').then(m => m.NotFoundComponent) 
//   }
];