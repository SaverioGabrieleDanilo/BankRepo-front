import { TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { LogoutButtonComponent } from './logout-button.component';
import { KeycloakService } from '../../../core/auth/keycloak.service';

describe('LogoutButtonComponent - accessibility', () => {
  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [LogoutButtonComponent],
      providers: [{ provide: KeycloakService, useValue: { logout: vi.fn() } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(LogoutButtonComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('non produce violazioni axe-core', async () => {
    const fixture = await createComponent();
    const results = await axe.run(fixture.nativeElement);
    expect(results.violations).toEqual([]);
  });

  it('espone un accessible name tramite aria-label, non tramite il testo dell\'icona', async () => {
    const fixture = await createComponent();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    expect(button.getAttribute('aria-label')).toBe('Logout');
    // L'icona a ligatura (material-symbols) contiene testo reale ("logout") che
    // andrebbe letto due volte da uno screen reader se non fosse nascosto.
    expect(button.querySelector('.material-symbols-outlined')?.getAttribute('aria-hidden')).toBe('true');
  });
});
