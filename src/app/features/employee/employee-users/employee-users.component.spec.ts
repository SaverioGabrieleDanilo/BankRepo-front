import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { EmployeeUsersPage } from './employee-users.component';
import { UserService } from '../../../core/user/services/user.service';
import { UserResponse, Page } from '../../../core/user/models/user.model';
import { KeycloakService } from '../../../core/auth/keycloak.service';

function user(overrides: Partial<UserResponse> = {}): UserResponse {
  return {
    id: 1,
    username: 'mario.rossi',
    email: 'mario.rossi@example.com',
    firstName: 'Mario',
    lastName: 'Rossi',
    dateOfBirth: '1990-01-01',
    role: 'CUSTOMER',
    status: 'ACTIVE',
    registrationStatus: 'APPROVED',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function pageOf(content: UserResponse[]): Page<UserResponse> {
  return { content, totalElements: content.length, totalPages: 1, number: 0, size: 100, first: true, last: true };
}

describe('EmployeeUsersPage', () => {
  async function setup(usersResult: Observable<Page<UserResponse>>) {
    await TestBed.configureTestingModule({
      imports: [EmployeeUsersPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: {} },
        { provide: UserService, useValue: { getPaginated: vi.fn().mockReturnValue(usersResult) } },
        { provide: KeycloakService, useValue: { userProfile: signal(null) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(EmployeeUsersPage);
    fixture.detectChanges();
    return fixture;
  }

  describe('caricamento e derivazione dello stato', () => {
    it('deriva "pending" da registrationStatus PENDING, indipendentemente dallo status', async () => {
      const fixture = await setup(of(pageOf([user({ id: 1, registrationStatus: 'PENDING', status: 'ACTIVE' })])));
      expect(fixture.componentInstance.customers()[0].status).toBe('pending');
    });

    it('deriva "blocked" da status SUSPENDED o CLOSED', async () => {
      const fixture = await setup(
        of(
          pageOf([
            user({ id: 1, status: 'SUSPENDED', registrationStatus: 'APPROVED' }),
            user({ id: 2, status: 'CLOSED', registrationStatus: 'APPROVED' }),
          ])
        )
      );
      const customers = fixture.componentInstance.customers();
      expect(customers[0].status).toBe('blocked');
      expect(customers[1].status).toBe('blocked');
    });

    it('deriva "active" altrimenti', async () => {
      const fixture = await setup(of(pageOf([user({ status: 'ACTIVE', registrationStatus: 'APPROVED' })])));
      expect(fixture.componentInstance.customers()[0].status).toBe('active');
    });

    it('totalUsers viene dal totalElements della pagina, pending/blocked dai dati caricati', async () => {
      const fixture = await setup(
        of(
          pageOf([
            user({ id: 1, registrationStatus: 'PENDING' }),
            user({ id: 2, status: 'SUSPENDED', registrationStatus: 'APPROVED' }),
            user({ id: 3, registrationStatus: 'APPROVED', status: 'ACTIVE' }),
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
            user({ id: 1, firstName: 'Mario', lastName: 'Rossi', registrationStatus: 'APPROVED', status: 'ACTIVE' }),
            user({ id: 2, firstName: 'Luigi', lastName: 'Verdi', registrationStatus: 'PENDING', status: 'ACTIVE' }),
            user({ id: 3, firstName: 'Anna', lastName: 'Bianchi', registrationStatus: 'APPROVED', status: 'SUSPENDED' }),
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

});
