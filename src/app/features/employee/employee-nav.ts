export interface EmployeeNavTab {
  label: string;
  icon: string;
  path: string;
}

// Le 4 pagine dell'area employee sono route indipendenti (non annidate),
// quindi ogni link usa routerLinkActiveOptions exact:true per evitare che
// '/employee' risulti "attivo" anche su '/employee/dashboard' ecc.
export const EMPLOYEE_NAV_TABS: readonly EmployeeNavTab[] = [
  { label: 'KPIs', icon: 'dashboard', path: '/employee/dashboard' },
  { label: 'Users', icon: 'group', path: '/employee/users' },
  { label: 'Approvals', icon: 'pending_actions', path: '/employee/approvals' },
  { label: 'Limits', icon: 'monitoring', path: '/employee/account-limits' },
];
