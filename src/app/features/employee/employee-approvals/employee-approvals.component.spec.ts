import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { EmployeeApprovalsPage } from './employee-approvals.component';
import { AccountAdminService } from '../../../core/bank-account/services/bank-account-admin.service';
import { BankAccountAdmin } from '../../../core/bank-account/models/bank-account-admin.model';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { Page } from '../../../core/user/models/user.model';

function account(overrides: Partial<BankAccountAdmin> = {}): BankAccountAdmin {
  return {
    id: 1,
    iban: 'IT00X0000000000000000001',
    balance: 0,
    status: 'PENDING',
    ownerId: 1,
    ownerUsername: 'mario.rossi',
    ownerFullName: 'Mario Rossi',
    openingDate: new Date().toISOString(),
    ...overrides,
  };
}

function pageOf(content: BankAccountAdmin[]): Page<BankAccountAdmin> {
  return { content, totalElements: content.length, totalPages: 1, number: 0, size: 100, first: true, last: true };
}

describe('EmployeeApprovalsPage', () => {
  let getAccounts: ReturnType<typeof vi.fn>;
  let approve: ReturnType<typeof vi.fn>;

  async function setup(accountsResult: Observable<Page<BankAccountAdmin>>) {
    getAccounts = vi.fn().mockReturnValue(accountsResult);
    approve = vi.fn();

    await TestBed.configureTestingModule({
      imports: [EmployeeApprovalsPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: {} },
        { provide: AccountAdminService, useValue: { getAccounts, approve } },
        { provide: KeycloakService, useValue: { userProfile: signal(null) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(EmployeeApprovalsPage);
    fixture.detectChanges();
    return fixture;
  }

  it('carica solo i conti PENDING, ignora gli altri stati', async () => {
    const fixture = await setup(
      of(pageOf([account({ id: 1, status: 'PENDING' }), account({ id: 2, status: 'ACTIVE' })]))
    );
    const component = fixture.componentInstance;

    expect(component.approvals().map((a) => a.id)).toEqual([1]);
    expect(component.totalPending()).toBe(1);
    expect(component.isLoading()).toBe(false);
  });

  it('segnala un errore visibile se il caricamento fallisce', async () => {
    const fixture = await setup(throwError(() => new Error('network error')));
    const component = fixture.componentInstance;

    expect(component.isLoading()).toBe(false);
    expect(component.loadError()).toBeTruthy();
    expect(component.approvals()).toEqual([]);
  });

  it('approve() ricarica la coda dal server quando ha successo', async () => {
    getAccounts = vi.fn()
      .mockReturnValueOnce(of(pageOf([account({ id: 1 })])))
      .mockReturnValueOnce(of(pageOf([])));
    approve = vi.fn().mockReturnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [EmployeeApprovalsPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: {} },
        { provide: AccountAdminService, useValue: { getAccounts, approve } },
        { provide: KeycloakService, useValue: { userProfile: signal(null) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(EmployeeApprovalsPage);
    fixture.detectChanges();

    fixture.componentInstance.approve(1);

    expect(approve).toHaveBeenCalledWith(1, true);
    expect(getAccounts).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.approvals()).toEqual([]);
    expect(fixture.componentInstance.totalPending()).toBe(0);
    expect(fixture.componentInstance.actionError()).toBeNull();
  });

  it('approve() mostra un errore e mantiene la richiesta in coda se fallisce', async () => {
    const fixture = await setup(of(pageOf([account({ id: 1 })])));
    approve.mockReturnValue(throwError(() => new Error('boom')));

    fixture.componentInstance.approve(1);

    expect(fixture.componentInstance.approvals().map((a) => a.id)).toEqual([1]);
    expect(fixture.componentInstance.actionError()).toBeTruthy();
    expect(fixture.componentInstance.isRemoving(1)).toBe(false);
  });

  it('reject() chiama approve() con approved=false', async () => {
    const fixture = await setup(of(pageOf([account({ id: 1 })])));
    approve.mockReturnValue(of({}));

    fixture.componentInstance.reject(1);

    expect(approve).toHaveBeenCalledWith(1, false);
  });

  it('toggleTodayFilter() mostra solo le richieste aperte oggi', async () => {
    const today = new Date().toISOString();
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();
    const fixture = await setup(
      of(
        pageOf([
          account({ id: 1, openingDate: today }),
          account({ id: 2, openingDate: yesterday }),
        ])
      )
    );
    const component = fixture.componentInstance;

    expect(component.filteredApprovals().length).toBe(2);

    component.toggleTodayFilter();
    expect(component.showTodayOnly()).toBe(true);
    expect(component.filteredApprovals().map((a) => a.id)).toEqual([1]);

    component.toggleTodayFilter();
    expect(component.filteredApprovals().length).toBe(2);
  });
});
