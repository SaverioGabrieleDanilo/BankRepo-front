import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { KeycloakProfile } from 'keycloak-js';
import { EmployeeAccountMenu } from './employee-account-menu.component';
import { KeycloakService } from '../../../core/auth/keycloak.service';

describe('EmployeeAccountMenu', () => {
  let logoutSpy: ReturnType<typeof vi.fn>;
  let userProfile: ReturnType<typeof signal<KeycloakProfile | null>>;

  beforeEach(async () => {
    logoutSpy = vi.fn();
    userProfile = signal<KeycloakProfile | null>(null);

    await TestBed.configureTestingModule({
      imports: [EmployeeAccountMenu],
      providers: [
        {
          provide: KeycloakService,
          useValue: {
            userProfile,
            logout: logoutSpy,
          },
        },
      ],
    }).compileComponents();
  });

  function createComponent() {
    const fixture = TestBed.createComponent(EmployeeAccountMenu);
    fixture.detectChanges();
    return fixture;
  }

  it('parte chiuso', () => {
    const fixture = createComponent();
    expect(fixture.componentInstance.isOpen()).toBe(false);
  });

  it('toggle() apre e richiude', () => {
    const fixture = createComponent();
    const component = fixture.componentInstance;

    component.toggle();
    expect(component.isOpen()).toBe(true);

    component.toggle();
    expect(component.isOpen()).toBe(false);
  });

  it('close() chiude anche se gia aperto', () => {
    const fixture = createComponent();
    const component = fixture.componentInstance;

    component.toggle();
    component.close();
    expect(component.isOpen()).toBe(false);
  });

  it('logout() chiama KeycloakService.logout()', () => {
    const fixture = createComponent();
    fixture.componentInstance.logout();
    expect(logoutSpy).toHaveBeenCalledOnce();
  });

  it('operatorName usa nome e cognome quando disponibili', () => {
    userProfile.set({ firstName: 'Mario', lastName: 'Rossi', username: 'mario.rossi' });
    const fixture = createComponent();
    expect(fixture.componentInstance.operatorName()).toBe('Mario Rossi');
    expect(fixture.componentInstance.operatorInitials()).toBe('MR');
  });

  it('operatorName ricade sullo username se manca nome/cognome', () => {
    userProfile.set({ username: 'mario.rossi' });
    const fixture = createComponent();
    expect(fixture.componentInstance.operatorName()).toBe('mario.rossi');
  });

  it('operatorName e vuoto se il profilo non e ancora caricato', () => {
    const fixture = createComponent();
    expect(fixture.componentInstance.operatorName()).toBe('');
  });
});
