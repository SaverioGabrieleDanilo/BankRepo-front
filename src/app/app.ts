import { Component, signal } from '@angular/core';
import { Router, NavigationEnd, RouterOutlet, ActivatedRoute } from '@angular/router';
import { filter, map, mergeMap } from 'rxjs/operators';
// import { SidebarComponent } from './components/navigation/sidebar/sidebar.component';
import { BottomNavbar } from './components/navigation/bottom-navbar/bottom-navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, BottomNavbar],
  template: `
    <!-- Navigazione Desktop
    <app-sidebar class="hidden md:block" /> -->
    
    <!-- Contenuto -->
    <main>
      <router-outlet></router-outlet>
    </main>

    <!-- Navigazione Mobile -->
    @if (showNav()) {
      <app-bottom-navbar></app-bottom-navbar>
    }
  `
})
export class App {
  protected readonly title = signal('front-bank-app');

  showNav = signal<boolean>(false);

  constructor(private router: Router, private activatedRoute: ActivatedRoute) {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(() => this.activatedRoute),
      map(route => {
        // Naviga attraverso la gerarchia delle rotte per trovare l'ultima attiva
        while (route.firstChild) route = route.firstChild;
        return route;
      }),
      mergeMap(route => route.data)
    ).subscribe(data => {
      // Imposta il signal basandosi sul flag definito nelle rotte
      this.showNav.set(!!data['showNav']);
    });
  }
}