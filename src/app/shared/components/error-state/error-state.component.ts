import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  standalone: true,
  templateUrl: './error-state.component.html',
  styleUrl: './error-state.component.scss',
})
export class ErrorState {
  icon = input<string>('error');
  title = input<string>('Qualcosa è andato storto');
  message = input<string>('Non è stato possibile caricare i dati. Riprova più tardi.');
  retryLabel = input<string>('Riprova');
  showRetry = input<boolean>(true);
  onRetry = output<void>();
}
