import { Component, ElementRef, effect, model, input, signal, computed, inject, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

export interface Contact {
  name: string;
  iban: string;
}

@Component({
  selector: 'app-recipient-selector',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './recipient-selector.component.html',
  styleUrls: ['./recipient-selector.component.scss']
})
export class RecipientSelector {
  private translate = inject(TranslateService);

  // --- TWO-WAY BINDING WITH THE PARENT ---
  isInternal = model<boolean>(false);
  recipientName = model<string>('');
  recipientIban = model<string>('');
  reason = model<string>('');

  // --- DATA RECEIVED FROM THE PARENT ---
  internalAccounts = input<Contact[]>([]);
  externalContacts = input<Contact[]>([]);

  // 1. New input to capture the IBAN selected as the source
  sourceAccountIban = input<string | undefined>('');

  // --- LOCAL STATE ---
  isModalOpen = signal<boolean>(false);

  private dialogRef = viewChild<ElementRef<HTMLElement>>('recipientDialog');
  private previouslyFocusedEl: HTMLElement | null = null;

  constructor() {
    effect(() => {
      if (this.isModalOpen()) {
        this.previouslyFocusedEl = document.activeElement as HTMLElement;
        queueMicrotask(() => this.dialogRef()?.nativeElement.focus());
      } else if (this.previouslyFocusedEl) {
        this.previouslyFocusedEl.focus();
        this.previouslyFocusedEl = null;
      }
    });
  }

  // 2. Filter the list if isInternal is active, excluding the source account
  modalList = computed(() => {
    if (this.isInternal()) {
      const activeSourceIban = this.sourceAccountIban();
      return this.internalAccounts().filter(acc => acc.iban !== activeSourceIban);
    }
    return this.externalContacts();
  });

  // --- LOCAL LOGIC ---
  onInternalTransferChange(checked: boolean) {
    this.isInternal.set(checked);

    if (checked) {
      this.recipientName.set(this.translate.instant('transfer.recipientSelector.selfTransfer'));
      this.recipientIban.set('');
      this.reason.set(this.translate.instant('transfer.recipientSelector.internalTransferReason'));
    } else {
      this.recipientName.set('');
      this.recipientIban.set('');
      this.reason.set('');
    }
  }

  openAccountModal() {
    this.isModalOpen.set(true);
  }

  closeAccountModal() {
    this.isModalOpen.set(false);
  }

  selectAccount(name: string, iban: string) {
    this.recipientName.set(name);
    this.recipientIban.set(iban);
    this.closeAccountModal();
  }
}