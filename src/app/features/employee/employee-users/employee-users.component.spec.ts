import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { EmployeeUsersPage } from './employee-users.component';
import { UserService, UserResponse } from '../../../core/services/user.service';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { Page } from '../../../core/services/user.service';

function user(overrides: Partial<UserResponse> = {}): UserResponse {
  return {
    id: 1,
    username: 'mario.rossi',
    email: 'mario.rossi@example.com',
    firstName: 'Mario',
    lastName: 'Rossi',
    dateOfBirth: '1990-01-01',
    role: 'CUSTOMER',
    status: 'ATTIVO',
    registrationStatus: 'APPROVED',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function pageOf(content: UserResponse[]): Page<UserResponse> {
  return { content, totalElements: content.length, totalPages: 1, number: 0, size: 100, first: true, last: true };
}

describe('EmployeeUsersPage', () => {
  let updateStatus: ReturnType<typeof vi.fn>;

  async function setup(usersResult: Observable<Page<UserResponse>>) {
    updateStatus = vi.fn();

    await TestBed.configureTestingModule({
      imports: [EmployeeUsersPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: {} },
        { provide: UserService, useValue: { getPaginated: vi.fn().mockReturnValue(usersResult), updateStatus } },
        { provide: KeycloakService, useValue: { userProfile: signal(null) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(EmployeeUsersPage);
    fixture.detectChanges();
    return fixture;
  }

  describe('caricamento e derivazione dello stato', () => {
    it('deriva "pending" da registrationStatus PENDING, indipendentemente dallo status', async () => {
      const fixture = await setup(of(pageOf([user({ id: 1, registrationStatus: 'PENDING', status: 'ATTIVO' })])));
      expect(fixture.componentInstance.customers()[0].status).toBe('pending');
    });

    it('deriva "blocked" da status SOSPESO o CHIUSO', async () => {
      const fixture = await setup(
        of(
          pageOf([
            user({ id: 1, status: 'SOSPESO', registrationStatus: 'APPROVED' }),
            user({ id: 2, status: 'CHIUSO', registrationStatus: 'APPROVED' }),
          ])
        )
      );
      const customers = fixture.componentInstance.customers();
      expect(customers[0].status).toBe('blocked');
      expect(customers[1].status).toBe('blocked');
    });

    it('deriva "active" altrimenti', async () => {
      const fixture = await setup(of(pageOf([user({ status: 'ATTIVO', registrationStatus: 'APPROVED' })])));
      expect(fixture.componentInstance.customers()[0].status).toBe('active');
    });

    it('totalUsers viene dal totalElements della pagina, pending/blocked dai dati caricati', async () => {
      const fixture = await setup(
        of(
          pageOf([
            user({ id: 1, registrationStatus: 'PENDING' }),
            user({ id: 2, status: 'SOSPESO', registrationStatus: 'APPROVED' }),
            user({ id: 3, registrationStatus: 'APPROVED', status: 'ATTIVO' }),
          ])
        )
      );
      const component = fixture.componentInstance;
      expect(component.totalUsers()).toBe(3);
      expect(component.pendingCount()).toBe(1);
      expect(component.blockedCount()).toBe(1);
    });

    it('segnala un errore visibile se il caricamento fallisce', async () => {
      const fixture = await setup(throwError(() => new Error('boom')));
      expect(fixture.componentInstance.loadError()).toBeTruthy();
      expect(fixture.componentInstance.isLoading()).toBe(false);
    });
  });

  describe('ricerca e filtro per stato', () => {
    async function setupWithMixedUsers() {
      return setup(
        of(
          pageOf([
            user({ id: 1, firstName: 'Mario', lastName: 'Rossi', registrationStatus: 'APPROVED', status: 'ATTIVO' }),
            user({ id: 2, firstName: 'Luigi', lastName: 'Verdi', registrationStatus: 'PENDING', status: 'ATTIVO' }),
            user({ id: 3, firstName: 'Anna', lastName: 'Bianchi', registrationStatus: 'APPROVED', status: 'SOSPESO' }),
          ])
        )
      );
    }

    it('filtra per nome (case-insensitive)', async () => {
      const fixture = await setupWithMixedUsers();
      fixture.componentInstance.onSearchInput('mario');
      expect(fixture.componentInstance.filteredCustomers().map((c) => c.id)).toEqual([1]);
    });

    it('filtra per customerCode (ID)', async () => {
      const fixture = await setupWithMixedUsers();
      fixture.componentInstance.onSearchInput('ID: 2');
      expect(fixture.componentInstance.filteredCustomers().map((c) => c.id)).toEqual([2]);
    });

    it('setStatusFilter() filtra per stato e chiude il menu filtro', async () => {
      const fixture = await setupWithMixedUsers();
      const component = fixture.componentInstance;
      component.toggleFilterMenu();

      component.setStatusFilter('blocked');

      expect(component.filteredCustomers().map((c) => c.id)).toEqual([3]);
      expect(component.isFilterMenuOpen()).toBe(false);
    });

    it('combina ricerca e filtro stato', async () => {
      const fixture = await setupWithMixedUsers();
      const component = fixture.componentInstance;
      component.setStatusFilter('pending');
      component.onSearchInput('anna');

      expect(component.filteredCustomers()).toEqual([]);
    });
  });

  describe('foglio azioni e View Profile', () => {
    it('openActions() seleziona il cliente e resetta errori/vista profilo precedenti', async () => {
      const fixture = await setup(of(pageOf([user({ id: 1 })])));
      const component = fixture.componentInstance;
      const customer = component.customers()[0];

      component.showProfile();
      component.openActions(customer);

      expect(component.selectedCustomer()).toEqual(customer);
      expect(component.viewingProfile()).toBe(false);
      expect(component.actionError()).toBeNull();
    });

    it('showProfile()/hideProfile() alternano la vista senza chiudere il foglio', async () => {
      const fixture = await setup(of(pageOf([user({ id: 1 })])));
      const component = fixture.componentInstance;
      component.openActions(component.customers()[0]);

      component.showProfile();
      expect(component.viewingProfile()).toBe(true);
      expect(component.selectedCustomer()).not.toBeNull();

      component.hideProfile();
      expect(component.viewingProfile()).toBe(false);
    });

    it('closeActions() chiude il foglio e resetta lo stato', async () => {
      const fixture = await setup(of(pageOf([user({ id: 1 })])));
      const component = fixture.componentInstance;
      component.openActions(component.customers()[0]);
      component.showProfile();

      component.closeActions();

      expect(component.selectedCustomer()).toBeNull();
      expect(component.viewingProfile()).toBe(false);
    });
  });

  describe('sospendi / sblocca', () => {
    it('suspend() aggiorna lo stato del cliente e chiude il foglio quando ha successo', async () => {
      const fixture = await setup(of(pageOf([user({ id: 1, status: 'ATTIVO', registrationStatus: 'APPROVED' })])));
      updateStatus.mockReturnValue(of({}));
      const component = fixture.componentInstance;
      const customer = component.customers()[0];
      component.openActions(customer);

      component.suspend(customer);

      expect(updateStatus).toHaveBeenCalledWith(1, 'SOSPESO');
      expect(component.customers()[0].status).toBe('blocked');
      expect(component.blockedCount()).toBe(1);
      expect(component.selectedCustomer()).toBeNull();
    });

    it('suspend() mostra un errore e NON chiude il foglio se fallisce', async () => {
      const fixture = await setup(of(pageOf([user({ id: 1, status: 'ATTIVO', registrationStatus: 'APPROVED' })])));
      updateStatus.mockReturnValue(throwError(() => new Error('boom')));
      const component = fixture.componentInstance;
      const customer = component.customers()[0];
      component.openActions(customer);

      component.suspend(customer);

      expect(component.actionError()).toBeTruthy();
      expect(component.selectedCustomer()).not.toBeNull();
      expect(component.customers()[0].status).toBe('active');
    });

    it('unblock() chiama updateStatus con ATTIVO', async () => {
      const fixture = await setup(of(pageOf([user({ id: 1, status: 'SOSPESO', registrationStatus: 'APPROVED' })])));
      updateStatus.mockReturnValue(of({}));
      const component = fixture.componentInstance;
      const customer = component.customers()[0];

      component.unblock(customer);

      expect(updateStatus).toHaveBeenCalledWith(1, 'ATTIVO');
      expect(component.customers()[0].status).toBe('active');
    });
  });
});
