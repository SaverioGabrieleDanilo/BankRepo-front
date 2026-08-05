export type AdminSection = 'kpis' | 'users' | 'approvals' | 'accounts' | 'txns';

export interface AdminNavItem {
  key: AdminSection;
  route: string;
  sidebarIcon: string;
  sidebarLabel: string;
  bottomNavIcon: string;
  bottomNavLabel: string;
}

// La sidebar desktop e la bottom-nav mobile usano icone/etichette diverse per
// lo stesso item (es. kpis: grid_view vs dashboard), quindi non e' un semplice
// elenco {icon, label} come EMPLOYEE_NAV_TABS: ogni item porta entrambe le varianti.
export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    key: 'kpis',
    route: '/admin/kpis',
    sidebarIcon: 'grid_view',
    sidebarLabel: 'admin.shared.sidebar.dashboard',
    bottomNavIcon: 'dashboard',
    bottomNavLabel: 'admin.shared.bottomNav.kpis',
  },
  {
    key: 'users',
    route: '/admin/users',
    sidebarIcon: 'group',
    sidebarLabel: 'admin.shared.sidebar.userManagement',
    bottomNavIcon: 'group',
    bottomNavLabel: 'admin.shared.bottomNav.users',
  },
  {
    key: 'approvals',
    route: '/admin/approvals',
    sidebarIcon: 'verified_user',
    sidebarLabel: 'admin.shared.sidebar.accountApprovals',
    bottomNavIcon: 'pending_actions',
    bottomNavLabel: 'admin.shared.bottomNav.approvals',
  },
  {
    key: 'accounts',
    route: '/admin/accounts',
    sidebarIcon: 'account_balance',
    sidebarLabel: 'admin.shared.sidebar.accountManagement',
    bottomNavIcon: 'account_balance',
    bottomNavLabel: 'admin.shared.bottomNav.accounts',
  },
  {
    key: 'txns',
    route: '/admin/txns',
    sidebarIcon: 'analytics',
    sidebarLabel: 'admin.shared.sidebar.monitoring',
    bottomNavIcon: 'monitoring',
    bottomNavLabel: 'admin.shared.bottomNav.txns',
  },
];
