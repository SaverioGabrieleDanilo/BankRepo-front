export interface EmployeeNavTab {
  label: string;
  icon: string;
  path: string;
}

// The 4 employee-area pages are independent routes (not nested), so each
// link uses routerLinkActiveOptions exact:true to avoid '/employee' showing
// as "active" on '/employee/dashboard' too, etc.
export const EMPLOYEE_NAV_TABS: readonly EmployeeNavTab[] = [
  { label: 'employee.nav.kpis', icon: 'dashboard', path: '/employee/dashboard' },
  { label: 'employee.nav.users', icon: 'group', path: '/employee/users' },
  { label: 'employee.nav.approvals', icon: 'pending_actions', path: '/employee/approvals' },
  { label: 'employee.nav.limits', icon: 'monitoring', path: '/employee/account-limits' },
];
