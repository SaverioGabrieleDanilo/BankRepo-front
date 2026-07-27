import { Component, computed, inject } from '@angular/core';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs/operators';
import { BottomNavbar } from './shared/components/navigation/bottom-navbar/bottom-navbar.component';
import { SidebarNav } from './shared/components/navigation/sidebar-nav/sidebar-nav.component';
import { Header } from './shared/components/header/header.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, BottomNavbar, SidebarNav, Header],
  styleUrls: ['./app.scss'],
  template: `
    @if (showHead()) {
      <app-header></app-header>
    }

    @if (showNav()) {
      <app-sidebar-nav></app-sidebar-nav>
    }

    <main [class.main--with-sidebar]="showNav()" [class.main--with-nav]="showNav()">
      <router-outlet></router-outlet>
    </main>

    @if (showNav()) {
      <app-bottom-navbar></app-bottom-navbar>
    }
  `,
})
export class App {
  private router = inject(Router);

  // 1. Creiamo un segnale reattivo che contiene sempre i 'data' della rotta attiva
  private routeData = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(() => this.getActiveRouteData())
    ),
    { initialValue: this.getActiveRouteData() } // Copre il primissimo render
  );

  // 2. Computiamo la visibilità. Se 'routeData' cambia, questi si aggiornano gratis.
  showHead = computed(() => this.routeData()['showHeader'] !== false);
  showNav = computed(() => this.routeData()['showNav'] !== false);

  // Metodo helper per estrarre i dati navigando l'albero delle rotte
  private getActiveRouteData() {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.data;
  }
}