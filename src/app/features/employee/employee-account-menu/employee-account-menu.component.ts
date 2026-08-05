import { Component, ElementRef, HostListener, computed, effect, inject, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { KeycloakService } from '../../../core/auth/keycloak.service';
import { initialsOf } from '../employee.utils';

/**
 * Hamburger icon shared by the 4 employee pages: opens a bottom sheet
 * (same visual pattern as the Users action sheet) with the operator's
 * identity and Logout. It used to be a purely decorative icon on each
 * of the 4 pages — extracted here once instead of duplicating it
 * (same reason initialsOf() was extracted into employee.utils.ts).
 */
@Component({
  selector: 'app-employee-account-menu',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './employee-account-menu.component.html',
  styleUrls: ['./employee-account-menu.component.scss'],
})
export class EmployeeAccountMenu {
  private keycloakService = inject(KeycloakService);

  isOpen = signal(false);

  private dialogRef = viewChild<ElementRef<HTMLElement>>('menuDialog');
  private previouslyFocusedEl: HTMLElement | null = null;

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        this.previouslyFocusedEl = document.activeElement as HTMLElement;
        queueMicrotask(() => this.dialogRef()?.nativeElement.focus());
      } else if (this.previouslyFocusedEl) {
        this.previouslyFocusedEl.focus();
        this.previouslyFocusedEl = null;
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.close();
    }
  }

  operatorName = computed(() => {
    const profile = this.keycloakService.userProfile();
    if (!profile) return '';
    return `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || profile.username || '';
  });

  operatorInitials = computed(() => initialsOf(this.operatorName() || 'Nexus Admin'));

  toggle(): void {
    this.isOpen.update((open) => !open);
  }

  close(): void {
    this.isOpen.set(false);
  }

  logout(): void {
    this.keycloakService.logout();
  }

  changePassword(): void {
    this.close();
    this.keycloakService.changePassword();
  }
}
