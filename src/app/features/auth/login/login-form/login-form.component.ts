import { Component, signal } from "@angular/core";
import { Router } from "@angular/router";
import { AuthService } from "../../auth.service";

@Component({
    selector: 'app-login-form',
    standalone: true,
    templateUrl:'./login-form.component.html',
    styleUrl : './login-form.component.scss'
})

export class LoginForm {
    identity = signal('');
    password = signal('');
    errorMessage = signal('');
    isLoading = signal(false);

    constructor(private authService: AuthService, private router: Router) {}

    onIdentityInput(event: Event): void {
        this.identity.set((event.target as HTMLInputElement).value);
    }

    onPasswordInput(event: Event): void {
        this.password.set((event.target as HTMLInputElement).value);
    }

    onSubmit(event: Event): void {
        event.preventDefault();
        this.errorMessage.set('');
        this.isLoading.set(true);

        this.authService.login({ username: this.identity(), password: this.password() }).subscribe({
            next: (response) => {
                this.isLoading.set(false);
                localStorage.setItem('access_token', response.access_token);
                this.router.navigate(['/dashboard']);
            },
            error: () => {
                this.isLoading.set(false);
                this.errorMessage.set('Credenziali non valide. Riprova.');
            }
        });
    }
};
