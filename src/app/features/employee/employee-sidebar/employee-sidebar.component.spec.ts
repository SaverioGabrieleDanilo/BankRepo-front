import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import axe from 'axe-core';
import { EmployeeSidebarComponent } from './employee-sidebar.component';
import { EMPLOYEE_NAV_TABS } from '../employee-nav';

describe('EmployeeSidebarComponent', () => {
  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [EmployeeSidebarComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(EmployeeSidebarComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('si crea', async () => {
    const fixture = await createComponent();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('espone gli EMPLOYEE_NAV_TABS invariati', async () => {
    const fixture = await createComponent();
    expect(fixture.componentInstance.navTabs).toBe(EMPLOYEE_NAV_TABS);
  });

  it('renderizza un link per ogni tab con label e icona corrette', async () => {
    const fixture = await createComponent();
    const links = fixture.nativeElement.querySelectorAll('a.sidebar-item');

    expect(links.length).toBe(EMPLOYEE_NAV_TABS.length);

    links.forEach((link: HTMLAnchorElement, index: number) => {
      const tab = EMPLOYEE_NAV_TABS[index];
      expect(link.textContent).toContain(tab.label);
      expect(link.querySelector('.material-symbols-outlined')?.textContent?.trim()).toBe(tab.icon);
    });
  });

  it('imposta il routerLink corretto per ogni tab', async () => {
    const fixture = await createComponent();
    const links: HTMLAnchorElement[] = Array.from(fixture.nativeElement.querySelectorAll('a.sidebar-item'));

    const hrefs = links.map((link) => link.getAttribute('href'));
    const expectedPaths = EMPLOYEE_NAV_TABS.map((tab) => tab.path);

    expect(hrefs).toEqual(expectedPaths);
  });

  it('espone la nav con un accessible name e nasconde le icone decorative', async () => {
    const fixture = await createComponent();
    const nav: HTMLElement = fixture.nativeElement.querySelector('nav.sidebar-nav');

    expect(nav.getAttribute('aria-label')).toBe('Employee navigation');

    const icons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.material-symbols-outlined'));
    icons.forEach((icon) => expect(icon.getAttribute('aria-hidden')).toBe('true'));
  });

  it('non produce violazioni axe-core', async () => {
    const fixture = await createComponent();
    const results = await axe.run(fixture.nativeElement);
    expect(results.violations).toEqual([]);
  });
});
