import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { EmployeeDashboardPage } from './employee-dashboard.component';
import { AccountAdminService, BankAccountAdmin } from '../../../core/services/account-admin.service';
import { TransactionService, TransactionAdmin } from '../../../core/services/transaction.service';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { Page } from '../../../core/services/user.service';

function account(overrides: Partial<BankAccountAdmin> = {}): BankAccountAdmin {
  return {
    id: 1,
    iban: 'IT00X0000000000000000001',
    balance: 0,
    status: 'IN_ATTESA',
    ownerId: 1,
    ownerUsername: 'mario.rossi',
    ownerFullName: 'Mario Rossi',
    openingDate: new Date().toISOString(),
    ...overrides,
  };
}

function transaction(overrides: Partial<TransactionAdmin> = {}): TransactionAdmin {
  return {
    id: 1,
    type: 'VERSAMENTO',
    amount: 100,
    status: 'ESEGUITA',
    description: null,
    transactionDate: new Date().toISOString(),
    payerFullName: 'Mario Rossi',
    payeeFullName: null,
    ...overrides,
  };
}

function pageOf<T>(content: T[]): Page<T> {
  return { content, totalElements: content.length, totalPages: 1, number: 0, size: 100, first: true, last: true };
}

describe('EmployeeDashboardPage', () => {
  async function setup(
    accountsResult: Observable<Page<BankAccountAdmin>>,
    transactionsResult: Observable<Page<TransactionAdmin>>
  ) {
    await TestBed.configureTestingModule({
      imports: [EmployeeDashboardPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: {} },
        { provide: AccountAdminService, useValue: { getAccounts: vi.fn().mockReturnValue(accountsResult) } },
        {
          provide: TransactionService,
          useValue: { getAdminTransactions: vi.fn().mockReturnValue(transactionsResult) },
        },
        { provide: KeycloakService, useValue: { userProfile: signal(null) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(EmployeeDashboardPage);
    fixture.detectChanges();
    return fixture;
  }

  it('conta solo i conti IN_ATTESA come approvazioni pendenti', async () => {
    const fixture = await setup(
      of(pageOf([account({ status: 'IN_ATTESA' }), account({ id: 2, status: 'ATTIVO' })])),
      of(pageOf([]))
    );
    expect(fixture.componentInstance.pendingApprovalsCount()).toBe(1);
  });

  it('mappa le transazioni recenti con nome pagatore o beneficiario', async () => {
    const fixture = await setup(
      of(pageOf([])),
      of(pageOf([transaction({ payerFullName: 'Mario Rossi', payeeFullName: null })]))
    );
    const activity = fixture.componentInstance.recentActivity();
    expect(activity.length).toBe(1);
    expect(activity[0].customerName).toBe('Mario Rossi');
    expect(activity[0].customerInitials).toBe('MR');
    expect(activity[0].description).toContain('VERSAMENTO');
    expect(fixture.componentInstance.isLoading()).toBe(false);
  });

  it('usa "N/D" se non c\'e ne pagatore ne beneficiario', async () => {
    const fixture = await setup(
      of(pageOf([])),
      of(pageOf([transaction({ payerFullName: null, payeeFullName: null })]))
    );
    expect(fixture.componentInstance.recentActivity()[0].customerName).toBe('N/D');
  });

  it('segnala un errore se il caricamento dei conti fallisce', async () => {
    const fixture = await setup(throwError(() => new Error('boom')), of(pageOf([])));
    expect(fixture.componentInstance.loadError()).toBeTruthy();
    expect(fixture.componentInstance.pendingApprovalsCount()).toBe(0);
  });

  it('segnala un errore e ferma il caricamento se le transazioni falliscono', async () => {
    const fixture = await setup(of(pageOf([])), throwError(() => new Error('boom')));
    expect(fixture.componentInstance.loadError()).toBeTruthy();
    expect(fixture.componentInstance.isLoading()).toBe(false);
  });
});
