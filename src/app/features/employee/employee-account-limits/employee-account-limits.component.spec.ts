import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { EmployeeAccountLimitsPage } from './employee-account-limits.component';
import {
  AccountAdminService,
} from '../../../core/bank-account/services/bank-account-admin.service';
import {
  BankAccountAdmin,
  AccountLimitsResponse,
} from '../../../core/bank-account/models/bank-account-admin.model';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { Page } from '../../../core/user/models/user.model';

function account(overrides: Partial<BankAccountAdmin> = {}): BankAccountAdmin {
  return {
    id: 1,
    iban: 'IT00X0000000000000000001',
    balance: 0,
    status: 'ACTIVE',
    ownerId: 1,
    ownerUsername: 'mario.rossi',
    ownerFullName: 'Mario Rossi',
    openingDate: new Date().toISOString(),
    ...overrides,
  };
}

function limits(overrides: Partial<AccountLimitsResponse> = {}): AccountLimitsResponse {
  return {
    accountId: 1,
    dailyWithdrawalLimit: 1000,
    singleTransactionLimit: 500,
    monthlyTransferLimit: 5000,
    dailyWithdrawalUsed: 0,
    monthlyTransferUsed: 0,
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function pageOf(content: BankAccountAdmin[]): Page<BankAccountAdmin> {
  return { content, totalElements: content.length, totalPages: 1, number: 0, size: 100, first: true, last: true };
}

function inputEvent(value: string): Event {
  return { target: { value } } as unknown as Event;
}

describe('EmployeeAccountLimitsPage', () => {
  let getLimits: ReturnType<typeof vi.fn>;
  let updateLimits: ReturnType<typeof vi.fn>;

  async function setup(accountsResult: Observable<Page<BankAccountAdmin>>) {
    getLimits = vi.fn().mockReturnValue(of(limits()));
    updateLimits = vi.fn();

    await TestBed.configureTestingModule({
      imports: [EmployeeAccountLimitsPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: {} },
        {
          provide: AccountAdminService,
          useValue: { getAccounts: vi.fn().mockReturnValue(accountsResult), getLimits, updateLimits },
        },
        { provide: KeycloakService, useValue: { userProfile: signal(null) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(EmployeeAccountLimitsPage);
    fixture.detectChanges();
    return fixture;
  }

  it('seleziona automaticamente il primo conto e ne carica i massimali', async () => {
    const fixture = await setup(of(pageOf([account({ id: 1 }), account({ id: 2 })])));
    const component = fixture.componentInstance;

    expect(component.selectedAccountId()).toBe(1);
    expect(getLimits).toHaveBeenCalledWith(1);
    expect(component.singleTransactionLimit()).toBe(500);
    expect(component.dailyWithdrawalLimit()).toBe(1000);
    expect(component.monthlyTransferLimit()).toBe(5000);
    expect(component.isLoadingAccounts()).toBe(false);
  });

  it('non seleziona nulla se non ci sono conti', async () => {
    const fixture = await setup(of(pageOf([])));
    expect(fixture.componentInstance.selectedAccountId()).toBeNull();
    expect(getLimits).not.toHaveBeenCalled();
  });

  it('segnala un errore se il caricamento dei conti fallisce', async () => {
    const fixture = await setup(throwError(() => new Error('boom')));
    expect(fixture.componentInstance.errorMessage()).toBeTruthy();
    expect(fixture.componentInstance.isLoadingAccounts()).toBe(false);
  });

  it('onSelectAccount() cambia conto e ricarica i massimali', async () => {
    const fixture = await setup(of(pageOf([account({ id: 1 }), account({ id: 2 })])));
    getLimits.mockReturnValue(of(limits({ accountId: 2, singleTransactionLimit: 999 })));

    fixture.componentInstance.onSelectAccount(2);

    expect(getLimits).toHaveBeenCalledWith(2);
    expect(fixture.componentInstance.selectedAccountId()).toBe(2);
    expect(fixture.componentInstance.singleTransactionLimit()).toBe(999);
  });

  it('segnala un errore se il caricamento dei massimali fallisce', async () => {
    const fixture = await setup(of(pageOf([account({ id: 1 })])));
    getLimits.mockReturnValue(throwError(() => new Error('boom')));

    fixture.componentInstance.onSelectAccount(1);

    expect(fixture.componentInstance.errorMessage()).toBeTruthy();
    expect(fixture.componentInstance.isLoadingLimits()).toBe(false);
  });

  it('gli input aggiornano i signal dei massimali, con fallback a 0 se non numerici', async () => {
    const fixture = await setup(of(pageOf([account({ id: 1 })])));
    const component = fixture.componentInstance;

    component.onSingleLimitInput(inputEvent('750'));
    component.onDailyLimitInput(inputEvent('abc'));
    component.onMonthlyLimitInput(inputEvent('3000'));

    expect(component.singleTransactionLimit()).toBe(750);
    expect(component.dailyWithdrawalLimit()).toBe(0);
    expect(component.monthlyTransferLimit()).toBe(3000);
  });

  it('saveChanges() salva e mostra "salvato" per un tempo limitato', async () => {
    vi.useFakeTimers();
    try {
      const fixture = await setup(of(pageOf([account({ id: 1 })])));
      updateLimits.mockReturnValue(of(limits()));
      const component = fixture.componentInstance;

      component.saveChanges();

      expect(updateLimits).toHaveBeenCalledWith(1, {
        singleTransactionLimit: 500,
        dailyWithdrawalLimit: 1000,
        monthlyTransferLimit: 5000,
      });
      expect(component.isSaving()).toBe(false);
      expect(component.isSaved()).toBe(true);

      vi.advanceTimersByTime(2000);
      expect(component.isSaved()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('saveChanges() mostra il messaggio di errore del backend se fallisce', async () => {
    const fixture = await setup(of(pageOf([account({ id: 1 })])));
    updateLimits.mockReturnValue(throwError(() => ({ error: { message: 'Limite troppo alto' } })));

    fixture.componentInstance.saveChanges();

    expect(fixture.componentInstance.errorMessage()).toBe('Limite troppo alto');
    expect(fixture.componentInstance.isSaving()).toBe(false);
    expect(fixture.componentInstance.isSaved()).toBe(false);
  });

  it('saveChanges() usa un messaggio generico se il backend non ne fornisce uno', async () => {
    const fixture = await setup(of(pageOf([account({ id: 1 })])));
    updateLimits.mockReturnValue(throwError(() => ({})));

    fixture.componentInstance.saveChanges();

    expect(fixture.componentInstance.errorMessage()).toBeTruthy();
  });

  it('saveChanges() non fa nulla se non c\'e un conto selezionato', async () => {
    const fixture = await setup(of(pageOf([])));

    fixture.componentInstance.saveChanges();

    expect(updateLimits).not.toHaveBeenCalled();
  });
});
