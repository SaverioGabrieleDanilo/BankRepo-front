import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { registerLocaleData } from '@angular/common';
import localeIt from '@angular/common/locales/it';
import { provideRouter } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

registerLocaleData(localeIt);
import axe from 'axe-core';
import { AccountDetailsPage } from './account-details.component';
import { BankAccountService } from '../../../core/bank-account/services/bank-account.service';
import { TransactionService } from '../../../core/transaction/services/transaction.service';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { BankAccount } from '../../../core/bank-account/models/bank-account.model';
import { AccountLimits } from '../../../core/bank-account/models/bank-account-admin.model';

const account: BankAccount = {
  id: 1,
  bankAccountType: 'CHECKING',
  iban: 'IT60X0542811101000000123456',
  balance: 0,
  ledgerBalance: 0,
  accruedInterest: 0,
  status: 'ACTIVE',
};

const limits: AccountLimits = {
  accountId: 1,
  dailyWithdrawalLimit: 1000,
  singleTransactionLimit: 5000,
  monthlyTransferLimit: 20000,
  dailyWithdrawalUsed: 0,
  monthlyTransferUsed: 0,
};

describe('AccountDetailsPage - accessibility del dialog "Manage Account"', () => {
  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AccountDetailsPage],
      providers: [
        provideRouter([]),
        provideTranslateService({ fallbackLang: 'it' }),
        { provide: ActivatedRoute, useValue: {} },
        {
          provide: BankAccountService,
          useValue: {
            getUserAccountsReal: vi.fn().mockReturnValue(of([account])),
            getLimits: vi.fn().mockReturnValue(of(limits)),
            closeAccount: vi.fn().mockReturnValue(of(undefined)),
            openBankAccount: vi.fn().mockReturnValue(of(account)),
          },
        },
        {
          provide: TransactionService,
          useValue: {
            getUserTransfers: vi.fn().mockReturnValue(of([])),
            giroconto: vi.fn().mockReturnValue(of({})),
            depositToAccount: vi.fn().mockReturnValue(of(undefined)),
          },
        },
        { provide: KeycloakService, useValue: { userProfile: signal(null) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AccountDetailsPage);
    fixture.detectChanges();
    return fixture;
  }

  async function openManageModal(fixture: ReturnType<typeof TestBed.createComponent<AccountDetailsPage>>) {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    fixture.componentInstance.openManageModal();
    fixture.detectChanges();
    TestBed.flushEffects();
    await Promise.resolve();
    fixture.detectChanges();

    return trigger;
  }

  it('espone il dialog con i corretti attributi ARIA', async () => {
    const fixture = await createComponent();
    await openManageModal(fixture);

    const dialog: HTMLElement = fixture.nativeElement.querySelector('.bottom-sheet-content');
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('manage-account-title');
    expect(document.getElementById('manage-account-title')?.textContent).toContain('Manage Account');
  });

  it('sposta il focus dentro il dialog quando viene aperto', async () => {
    const fixture = await createComponent();
    await openManageModal(fixture);

    const dialog: HTMLElement = fixture.nativeElement.querySelector('.bottom-sheet-content');
    expect(document.activeElement).toBe(dialog);
  });

  it('chiude il dialog con Escape e ripristina il focus sul trigger', async () => {
    const fixture = await createComponent();
    const trigger = await openManageModal(fixture);

    const dialog: HTMLElement = fixture.nativeElement.querySelector('.bottom-sheet-content');
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.isManageModalOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);

    trigger.remove();
  });

  it('non produce violazioni axe-core sul dialog aperto', async () => {
    const fixture = await createComponent();
    await openManageModal(fixture);

    const results = await axe.run(fixture.nativeElement);
    expect(results.violations).toEqual([]);
  });
});
