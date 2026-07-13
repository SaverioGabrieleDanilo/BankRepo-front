// app.routes.ts
import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  // 1. Reindirizzamento automatico alla pagina di login se il path è vuoto
  { 
    path: '', 
    redirectTo: 'landing', 
    pathMatch: 'full' 
  },

  { 
    path: 'landing', 
    loadComponent: () => import('./features/landing/landing').then(m => m.Landing),
    title: 'Benvenuto - Mia Applicazione'
  },

  // 2. Rotta per la pagina di Login (Lazy Loaded)
  { 
    path: 'login', 
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.Login),
    title: 'Login - Mia Applicazione' // Imposta automaticamente il tag <title> del browser
  },

  { 
    path: 'register', 
    loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegistrationComponent),
    title: 'Register - Mia Applicazione' // Imposta automaticamente il tag <title> del browser
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    title: 'Register - Mia Applicazione', // Imposta automaticamente il tag <title> del browser
    data: { showNav: true }
  },
  {
    path: 'account-details',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account-details/account-details.component').then(m => m.AccountDetails),
    title: 'Register - Mia Applicazione', // Imposta automaticamente il tag <title> del browser
    data: { showNav: true }
  },
  {
    path: 'transfer',
    canActivate: [authGuard],
    loadComponent: () => import('./features/transfer/transfer.component').then(m => m.TransferPage),
    title: 'Register - Mia Applicazione', // Imposta automaticamente il tag <title> del browser
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfilePage),
    title: 'Register - Mia Applicazione',
    data: { showNav: true } // Imposta automaticamente il tag <title> del browser
  },
  {
    path: 'accounts',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account/account.component').then(m => m.AccountPage),
    title: 'Register - Mia Applicazione',
    data: { showNav: true } // Imposta automaticamente il tag <title> del browser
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


