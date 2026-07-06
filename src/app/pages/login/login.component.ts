import { Component } from '@angular/core';
import { BentoGrid } from '../../layout/bento-grid/bento-grid.component';
import { LoginForm } from '../../auth/login-form/login-form.component';
@Component({
  selector: 'app-login',
  imports: [BentoGrid, LoginForm],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class Login {
  onBack(): void {
    window.history.back(); // Sfrutta la cronologia del browser per tornare alla pagina precedente
  }
}
