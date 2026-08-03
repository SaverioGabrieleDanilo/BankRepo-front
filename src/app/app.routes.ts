// app.routes.ts
import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { adminGuard } from './core/auth/admin.guard';
import { employeeGuard } from './core/auth/employee.guard';
import { postLoginGuard } from './core/auth/post-login.guard';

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
    path: 'post-login',
    canActivate: [authGuard, postLoginGuard],
    loadComponent: () => import('./core/auth/post-login.component').then((m) => m.PostLoginComponent),
    data: { showHeader: false, showNav: false },
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/customer/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    title: 'Dashboard - Mia Applicazione', // Corretto
  },
  {
    path: 'accounts',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/customer/account-details/account-details.component').then(
        (m) => m.AccountDetailsPage,
      ),
    title: 'Dettagli Conto - Mia Applicazione', // Corretto
  },
  {
    path: 'transfer',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/customer/transfer/transfer-layout.component').then((m) => m.TransferPage),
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
          import('./features/customer/transfer/transfer-data/transfer-data.component').then(
            (m) => m.TransferDataPage,
          ),
        title: 'Inserimento Dati - Mia Applicazione',
      },
      {
        path: 'summary', // l'URL finale sarà /transfer/summary
        loadComponent: () =>
          import('./features/customer/transfer/transfer-summary/transfer-summary.component').then(
            (m) => m.TransferSummaryPage,
          ),
        title: 'Riepilogo - Mia Applicazione',
      },
      {
        path: 'success', // l'URL finale sarà /transfer/succeeded
        loadComponent: () =>
          import('./features/customer/transfer/transfer-success/transfer-success.component').then(
            (m) => m.TransferSuccessPage,
          ),
        title: 'Operazione Eseguita - Mia Applicazione',
      },
    ],
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./features/customer/profile/profile.component').then((m) => m.ProfilePage),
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
      import('./features/customer/transaction-details/transaction-details.component').then(
        (m) => m.TransactionDetailComponent,
      ),
    title: 'Conti - Mia Applicazione', // Corretto
  },
  {
    path: 'accounts/history',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/customer/transaction-history/transaction-history.component').then(
        (m) => m.TransactionHistoryComponent,
      ),
    title: 'Conti - Mia Applicazione',
  },
  {
    path: 'customer/contacts',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/customer/contacts/contacts.component').then((m) => m.ContactsPage),
    title: 'Rubrica - Mia Applicazione',
  },
  {
    path: 'customer/account-limits',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/customer/account-limits/account-limits.component').then(
        (m) => m.AccountLimitsPage,
      ),
    title: 'Limiti Conto - Mia Applicazione',
  },
  {
    path: 'admin/kpis',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/kpis/admin-kpis.component').then((m) => m.AdminKpisPage),
    data: { showHeader: false, showNav: false },
    title: 'Overview - Nexus Admin',
  },
  {
    path: 'admin/users',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/users/admin-users.component').then((m) => m.AdminUsersPage),
    data: { showHeader: false, showNav: false },
    title: 'Gestione utenti - Nexus Admin',
  },
  {
    path: 'admin/txns',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/txns/admin-txns.component').then((m) => m.AdminTxnsPage),
    data: { showHeader: false, showNav: false },
    title: 'Transazioni - Nexus Admin',
  },
  {
    path: 'admin/approvals',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/approvals/admin-approvals.component').then((m) => m.AdminApprovalsPage),
    data: { showHeader: false, showNav: false },
    title: 'Approvazioni - Nexus Admin',
  },
  {
    path: 'admin/accounts',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/accounts/admin-accounts.component').then((m) => m.AdminAccountsPage),
    data: { showHeader: false, showNav: false },
    title: 'Gestione Conti - Nexus Admin',
  },
  { path: 'employee', redirectTo: 'employee/dashboard', pathMatch: 'full' },
  {
    path: 'employee/approvals',
    canActivate: [authGuard, employeeGuard],
    loadComponent: () =>
      import('./features/employee/employee-approvals/employee-approvals.component').then(
        (m) => m.EmployeeApprovalsPage
      ),
    data: { showHeader: false, showNav: false },
    title: 'Gestione Approvazioni - Mia Applicazione',
  },
  {
    path: 'employee/dashboard',
    canActivate: [authGuard, employeeGuard],
    loadComponent: () =>
      import('./features/employee/employee-dashboard/employee-dashboard.component').then((m) => m.EmployeeDashboardPage),
    data: { showHeader: false, showNav: false },
    title: 'Dashboard Amministrazione - Mia Applicazione',
  },
  {
    path: 'employee/users',
    canActivate: [authGuard, employeeGuard],
    loadComponent: () =>
      import('./features/employee/employee-users/employee-users.component').then((m) => m.EmployeeUsersPage),
    data: { showHeader: false, showNav: false },
    title: 'Gestione Utenti - Mia Applicazione',
  },
  {
    path: 'employee/account-limits',
    canActivate: [authGuard, employeeGuard],
    loadComponent: () =>
      import('./features/employee/employee-account-limits/employee-account-limits.component').then(
        (m) => m.EmployeeAccountLimitsPage
      ),
    data: { showHeader: false, showNav: false },
    title: 'Limiti Conto - Mia Applicazione',
  },
];
