export type AdminSection = 'kpis' | 'users' | 'approvals' | 'accounts' | 'txns';

export interface AdminNavItem {
  key: AdminSection;
  route: string;
  sidebarIcon: string;
  sidebarLabel: string;
  bottomNavIcon: string;
  bottomNavLabel: string;
}

// The desktop sidebar and the mobile bottom-nav use different icons/labels for
// the same item (e.g. kpis: grid_view vs dashboard), so this isn't a simple
// {icon, label} list like EMPLOYEE_NAV_TABS: each item carries both variants.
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
