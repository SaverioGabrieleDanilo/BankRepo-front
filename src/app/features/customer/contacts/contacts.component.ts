import { Component, ElementRef, effect, inject, OnInit, signal, computed, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ContactService } from '../../../core/contact/services/contact.service';
import { Contact, CreateContactRequest } from '../../../core/contact/models/contact.model';

@Component({
  selector: 'app-contacts',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  templateUrl: './contacts.component.html',
  styleUrls: ['./contacts.component.scss'],
})
export class ContactsPage implements OnInit {
  private contactService = inject(ContactService);
  private translate = inject(TranslateService);

  contacts = signal<Contact[]>([]);
  isLoading = signal(true);
  loadError = signal<string | null>(null);
  deleteError = signal<string | null>(null);
  searchTerm = signal('');
  selectedContact = signal<Contact | null>(null);
  confirmDelete = signal(false);

  showForm = signal(false);
  formName = signal('');
  formSurname = signal('');
  formIban = signal('');
  formEmail = signal('');
  formNote = signal('');
  formError = signal<string | null>(null);
  isSaving = signal(false);

  filteredContacts = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) return this.contacts();
    return this.contacts().filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.surname.toLowerCase().includes(term) ||
        c.iban.toLowerCase().includes(term) ||
        (c.email && c.email.toLowerCase().includes(term)),
    );
  });

  totalCount = computed(() => this.contacts().length);

  private contactDialogRef = viewChild<ElementRef<HTMLElement>>('contactDialog');
  private newContactDialogRef = viewChild<ElementRef<HTMLElement>>('newContactDialog');
  private previouslyFocusedEl: HTMLElement | null = null;

  // Basic focus management for the contact-detail and new-contact dialogs:
  // remember what had focus before opening and restore it on close, since
  // these aren't native <dialog> elements and won't do this automatically.
  constructor() {
    effect(() => {
      const contact = this.selectedContact();
      if (contact) {
        this.previouslyFocusedEl = document.activeElement as HTMLElement;
        queueMicrotask(() => this.contactDialogRef()?.nativeElement.focus());
      } else if (this.previouslyFocusedEl && !this.showForm()) {
        this.previouslyFocusedEl.focus();
        this.previouslyFocusedEl = null;
      }
    });

    effect(() => {
      if (this.showForm()) {
        this.previouslyFocusedEl = document.activeElement as HTMLElement;
        queueMicrotask(() => this.newContactDialogRef()?.nativeElement.focus());
      } else if (this.previouslyFocusedEl && !this.selectedContact()) {
        this.previouslyFocusedEl.focus();
        this.previouslyFocusedEl = null;
      }
    });
  }

  ngOnInit(): void {
    this.loadContacts();
  }

  private loadContacts(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.contactService.getContacts().subscribe({
      next: (data) => {
        this.contacts.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.loadError.set(this.translate.instant('customer.contacts.errors.loadFailed'));
        this.isLoading.set(false);
      },
    });
  }

  onSearchInput(term: string): void {
    this.searchTerm.set(term);
  }

  getInitials(contact: Contact): string {
    return `${contact.name.charAt(0)}${contact.surname.charAt(0)}`.toUpperCase();
  }

  openForm(): void {
    this.formName.set('');
    this.formSurname.set('');
    this.formIban.set('');
    this.formEmail.set('');
    this.formNote.set('');
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.formError.set(null);
  }

  saveContact(): void {
    const request: CreateContactRequest = {
      name: this.formName().trim(),
      surname: this.formSurname().trim(),
      iban: this.formIban().trim(),
      email: this.formEmail().trim() || undefined,
      note: this.formNote().trim() || undefined,
    };

    if (!request.name || !request.surname || !request.iban) {
      this.formError.set(this.translate.instant('customer.contacts.errors.requiredFields'));
      return;
    }

    this.isSaving.set(true);
    this.formError.set(null);

    this.contactService.createContact(request).subscribe({
      next: (created) => {
        this.contacts.update((list) => [created, ...list]);
        this.isSaving.set(false);
        this.closeForm();
      },
      error: () => {
        this.formError.set(this.translate.instant('customer.contacts.errors.saveFailed'));
        this.isSaving.set(false);
      },
    });
  }

  openContact(contact: Contact): void {
    this.selectedContact.set(contact);
    this.confirmDelete.set(false);
    this.deleteError.set(null);
  }

  closeContact(): void {
    this.selectedContact.set(null);
    this.confirmDelete.set(false);
    this.deleteError.set(null);
  }

  promptDelete(): void {
    this.confirmDelete.set(true);
  }

  cancelDelete(): void {
    this.confirmDelete.set(false);
    this.deleteError.set(null);
  }

  deleteContact(): void {
    const contact = this.selectedContact();
    if (!contact) return;

    this.contactService.deleteContact(contact.id).subscribe({
      next: () => {
        this.contacts.update((list) => list.filter((c) => c.id !== contact.id));
        this.closeContact();
      },
      error: () => {
        this.deleteError.set(this.translate.instant('customer.contacts.errors.deleteFailed'));
        this.confirmDelete.set(false);
      },
    });
  }
}
