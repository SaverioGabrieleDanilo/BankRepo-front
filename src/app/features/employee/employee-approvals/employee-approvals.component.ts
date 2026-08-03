import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AccountAdminService } from '../../../core/bank-account/services/bank-account-admin.service';
import { BankAccountAdmin } from '../../../core/bank-account/models/bank-account-admin.model';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { AdminTransaction } from '../../../core/transaction/models/transaction.model';
import { initialsOf } from '../employee.utils';
import { EmployeeSidebarComponent } from '../employee-sidebar/employee-sidebar.component';
import { EmployeeTopbarComponent } from '../employee-topbar/employee-topbar.component';
import { EmployeeBottomNavComponent } from '../employee-bottom-nav/employee-bottom-nav.component';

export interface AccountApproval {
  id: number;
  name: string;
  initials: string;
  accountType: string;
  balance: number;
  openingDate: string;
  openedToday: boolean;
}

@Component({
  selector: 'app-employee-approvals',
  standalone: true,
  imports: [
    EmployeeSidebarComponent,
    EmployeeTopbarComponent,
    EmployeeBottomNavComponent,
    CurrencyPipe,
    DatePipe,
    TranslatePipe,
  ],
  templateUrl: './employee-approvals.component.html',
  styleUrls: ['./employee-approvals.component.scss'],
})
export class EmployeeApprovalsPage implements OnInit {
  private accountAdminService = inject(AccountAdminService);
  private transactionService = inject(TransactionService);
  private translate = inject(TranslateService);

  totalPending = signal(0);
  pendingToday = signal(0);

  approvals = signal<AccountApproval[]>([]);
  isLoading = signal<boolean>(true);
  removingIds = signal<Set<number>>(new Set());
  loadError = signal<string | null>(null);
  actionError = signal<string | null>(null);

  pendingDeposits = signal<AdminTransaction[]>([]);
  isLoadingDeposits = signal<boolean>(true);
  depositRemovingIds = signal<Set<number>>(new Set());
  depositLoadError = signal<string | null>(null);
  depositActionError = signal<string | null>(null);

  showTodayOnly = signal(false);
  filteredApprovals = computed(() =>
    this.showTodayOnly() ? this.approvals().filter((a) => a.openedToday) : this.approvals()
  );

  toggleTodayFilter(): void {
    this.showTodayOnly.update((v) => !v);
  }

  ngOnInit(): void {
    this.loadPendingApprovals();
    this.loadPendingDeposits();
  }

  private loadPendingDeposits(): void {
    this.isLoadingDeposits.set(true);
    this.depositLoadError.set(null);
    this.transactionService.getTransactions(0, 100).subscribe({
      next: (page) => {
        this.pendingDeposits.set(
          page.content.filter((tx) => tx.status === 'PENDING' && tx.type === 'DEPOSIT')
        );
        this.isLoadingDeposits.set(false);
      },
      error: () => {
        this.isLoadingDeposits.set(false);
        this.depositLoadError.set(this.translate.instant('employee.approvals.errors.loadDepositsFailed'));
      },
    });
  }

  isRemovingDeposit(id: number): boolean {
    return this.depositRemovingIds().has(id);
  }

  approveDeposit(id: number): void {
    this.resolveDeposit(id, true);
  }

  rejectDeposit(id: number): void {
    this.resolveDeposit(id, false);
  }

  private resolveDeposit(id: number, approved: boolean): void {
    this.depositRemovingIds.update((ids) => new Set(ids).add(id));
    this.depositActionError.set(null);
    this.transactionService.approveTransaction(id, approved).subscribe({
      next: () => {
        this.stopRemovingDeposit(id);
        this.loadPendingDeposits();
      },
      error: () => {
        this.stopRemovingDeposit(id);
        this.depositActionError.set(
          this.translate.instant(
            approved
              ? 'employee.approvals.errors.approveDepositFailed'
              : 'employee.approvals.errors.rejectDepositFailed'
          )
        );
      },
    });
  }

  private stopRemovingDeposit(id: number): void {
    this.depositRemovingIds.update((ids) => {
      const next = new Set(ids);
      next.delete(id);
      return next;
    });
  }

  maskIban(iban: string): string {
    return iban.length <= 4 ? iban : `••••${iban.slice(-4)}`;
  }

  private loadPendingApprovals(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.accountAdminService.getAccounts(0, 100).subscribe({
      next: (page) => {
        const today = new Date().toDateString();
        const pending: AccountApproval[] = page.content
          .filter((acc) => acc.status === 'PENDING')
          .map((acc: BankAccountAdmin) => ({
            id: acc.id,
            name: acc.ownerFullName,
            initials: initialsOf(acc.ownerFullName),
            accountType: acc.iban,
            balance: acc.balance,
            openingDate: acc.openingDate,
            openedToday: new Date(acc.openingDate).toDateString() === today,
          }));
        this.approvals.set(pending);
        this.totalPending.set(pending.length);
        this.pendingToday.set(pending.filter((a) => a.openedToday).length);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.loadError.set(this.translate.instant('employee.approvals.errors.loadApprovalsFailed'));
      },
    });
  }

  isRemoving(id: number): boolean {
    return this.removingIds().has(id);
  }

  approve(id: number): void {
    this.resolveApproval(id, true);
  }

  reject(id: number): void {
    this.resolveApproval(id, false);
  }

  private resolveApproval(id: number, approved: boolean): void {
    this.removingIds.update((ids) => new Set(ids).add(id));
    this.actionError.set(null);
    this.accountAdminService.approve(id, approved).subscribe({
      next: () => {
        this.stopRemoving(id);
        this.loadPendingApprovals();
      },
      error: () => {
        this.stopRemoving(id);
        this.actionError.set(
          this.translate.instant(
            approved ? 'employee.approvals.errors.approveFailed' : 'employee.approvals.errors.rejectFailed'
          )
        );
      },
    });
  }

  private stopRemoving(id: number): void {
    this.removingIds.update((ids) => {
      const next = new Set(ids);
      next.delete(id);
      return next;
    });
  }
}
