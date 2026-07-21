// app.routes.ts
import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  // 1. Reindirizzamento automatico alla pagina di landing se il path è vuoto
  { path: '', redirectTo: 'landing', pathMatch: 'full' },

  {
    path: 'landing',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
    data: { showHeader: false, showNav: false },
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.Login),
    data: { showHeader: false, showNav: false },
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegistrationComponent),
    data: { showHeader: false, showNav: false },
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    title: 'Dashboard - Mia Applicazione', // Corretto
  },
  {
    path: 'accounts',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/account-details/account-details.component').then(
        (m) => m.AccountDetailsPage,
      ),
    title: 'Dettagli Conto - Mia Applicazione', // Corretto
  },
  {
    path: 'transfer',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/transfer/transfer-layout.component').then((m) => m.TransferPage),
    data: { showNav: false },
    title: 'Trasferimenti - Mia Applicazione', // Corretto
    children: [
      {
        path: '',
        redirectTo: 'data',
        pathMatch: 'full',
      },
      {
        path: 'data', // l'URL finale sarà /transfer/data
        loadComponent: () =>
          import('./features/transfer/transfer-data/transfer-data.component').then(
            (m) => m.TransferDataPage,
          ),
        title: 'Inserimento Dati - Mia Applicazione',
      },
      {
        path: 'summary', // l'URL finale sarà /transfer/summary
        loadComponent: () =>
          import('./features/transfer/transfer-summary/transfer-summary.component').then(
            (m) => m.TransferSummaryPage,
          ),
        title: 'Riepilogo - Mia Applicazione',
      },
      {
        path: 'success', // l'URL finale sarà /transfer/succeeded
        loadComponent: () =>
          import('./features/transfer/transfer-success/transfer-success.component').then(
            (m) => m.TransferSuccessPage,
          ),
        title: 'Operazione Eseguita - Mia Applicazione',
      },
    ],
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile.component').then((m) => m.ProfilePage),
    title: 'Profilo - Mia Applicazione', // Corretto
  },
  // {
  //   path: 'accounts',
  //   canActivate: [authGuard],
  //   loadComponent: () => import('./features/account/account.component').then((m) => m.AccountPage),
  //   title: 'Conti - Mia Applicazione', // Corretto
  // },
  {
    path: 'transactions/:id/details',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/transaction-details/transaction-details.component').then(
        (m) => m.TransactionDetailComponent,
      ),
    title: 'Conti - Mia Applicazione', // Corretto
  },
  {
    path: 'accounts/history',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/transaction-history/transaction-history.component').then(
        (m) => m.TransactionHistoryComponent,
      ),
    title: 'Conti - Mia Applicazione', // Corretto
  },
];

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
