import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminCreateUserRequest, Role } from '../../../../core/user/models/user.model';

const EMPTY_NEW_USER: AdminCreateUserRequest = {
  username: '',
  password: '',
  firstName: '',
  lastName: '',
  email: '',
  dateOfBirth: '',
  role: 'CUSTOMER',
};

@Component({
  selector: 'app-admin-create-user-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './admin-create-user-modal.component.html',
  styleUrls: ['./admin-create-user-modal.component.scss'],
})
export class AdminCreateUserModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() error: string | null = null;
  @Input() isSubmitting = false;
  @Input() roleOptions: { label: string; value: Role }[] = [];

  @Output() closed = new EventEmitter<void>();
  @Output() submitted = new EventEmitter<AdminCreateUserRequest>();

  newUserForm = signal<AdminCreateUserRequest>({ ...EMPTY_NEW_USER });
  isNewPasswordVisible = signal(false);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue) {
      this.newUserForm.set({ ...EMPTY_NEW_USER });
      this.isNewPasswordVisible.set(false);
    }
  }

  onFieldInput(field: keyof AdminCreateUserRequest, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.newUserForm.update((form) => ({ ...form, [field]: value }));
  }

  toggleOpenAccount(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.newUserForm.update((form) => ({ ...form, openAccount: checked, initialBalance: checked ? form.initialBalance : undefined }));
  }

  onInitialBalanceInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const parsed = value.trim() ? parseFloat(value.replace(',', '.')) : undefined;
    this.newUserForm.update((form) => ({ ...form, initialBalance: parsed !== undefined && !isNaN(parsed) ? parsed : undefined }));
  }

  togglePasswordVisibility(): void {
    this.isNewPasswordVisible.update((visible) => !visible);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.submitted.emit({ ...this.newUserForm() });
  }

  onClose(): void {
    this.closed.emit();
  }
}
