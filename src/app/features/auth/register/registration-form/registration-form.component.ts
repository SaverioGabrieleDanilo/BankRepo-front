import { Component, inject, signal, computed, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../../core/auth/services/auth.service';


@Component({
  selector: 'app-registration-form',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './registration-form.component.html',
  styleUrls: ['./registration-form.component.scss']
})
export class RegistrationFormComponent {
  private translate = inject(TranslateService);

  // --- EXIT SIGNAL (OUTPUT) ---
  // Notifies the parent when the user clicks "Back" from the first step to leave the page
  exitRegistration = output<void>();

  constructor(private authService: AuthService, private router: Router) {}

  // --- INTERNAL STATE SIGNALS ---
  currentStep = signal<number>(1);
  isPasswordVisible = signal<boolean>(false);
  passwordValue = signal<string>('');

  // --- PERSONAL DATA FIELD SIGNALS (needed to connect registration to the backend) ---
  firstName = signal('');
  lastName = signal('');
  username = signal('');
  email = signal('');
  dateOfBirth = signal('');

  errorMessage = signal('');
  isLoading = signal(false);

  onFirstNameInput(event: Event): void {
    this.firstName.set((event.target as HTMLInputElement).value);
  }

  onLastNameInput(event: Event): void {
    this.lastName.set((event.target as HTMLInputElement).value);
  }

  onUsernameInput(event: Event): void {
    this.username.set((event.target as HTMLInputElement).value);
  }

  onEmailInput(event: Event): void {
    this.email.set((event.target as HTMLInputElement).value);
  }

  onDateOfBirthInput(event: Event): void {
    this.dateOfBirth.set((event.target as HTMLInputElement).value);
  }

  // --- COMPUTED SIGNALS (PASSWORD VALIDATION) ---
  // Separate checks (no longer a single "digit OR symbol") to exactly mirror
  // the Keycloak realm's password policy: length(8) + digits(1) + upperCase(1) +
  // lowerCase(1) + specialChars(1) — otherwise the UI says "valid" for passwords
  // the backend rejects anyway.
  hasMinLength = computed(() => this.passwordValue().length >= 8);
  hasDigit = computed(() => /[0-9]/.test(this.passwordValue()));
  hasLowercase = computed(() => /[a-z]/.test(this.passwordValue()));
  hasUppercase = computed(() => /[A-Z]/.test(this.passwordValue()));
  hasSpecialChar = computed(() => /[^a-zA-Z0-9]/.test(this.passwordValue()));

  passwordStrength = computed(() => {
    const val = this.passwordValue();
    if (!val) return 0;

    let score = 0;
    if (this.hasMinLength()) score++;
    if (this.hasDigit() && this.hasSpecialChar()) score++;
    if (this.hasUppercase() && this.hasLowercase()) score++;
    if (val.length > 12) score++;

    return score;
  });

  // --- STEP NAVIGATION CONTROL ---
  goToStep(step: number): void {
    if (step >= 1 && step <= 3) {
      this.currentStep.set(step);
    }
  }

  handleBack(): void {
    if (this.currentStep() > 1) {
      this.currentStep.update(step => step - 1);
    } else {
      // If we're on the first step, tell the parent the user wants to exit
      this.exitRegistration.emit();
    }
  }

  // --- COMPONENT UTILITIES ---
  togglePassword(): void {
    this.isPasswordVisible.update(visible => !visible);
  }

  onPasswordInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    this.passwordValue.set(inputElement.value);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.errorMessage.set('');
    this.isLoading.set(true);

    this.authService.register({
      username: this.username(),
      password: this.passwordValue(),
      firstName: this.firstName(),
      lastName: this.lastName(),
      email: this.email(),
      dateOfBirth: this.dateOfBirth()
    }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/login']);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set(this.translate.instant('auth.register.form.error'));
      }
    });
  }
}