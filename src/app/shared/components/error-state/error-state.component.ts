import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-state',
  standalone: true,
  templateUrl: './error-state.component.html',
  styleUrl: './error-state.component.scss',
})
export class ErrorState {
  icon = input<string>('error');
  title = input<string>('Something went wrong');
  message = input<string>('We could not load the data. Please try again later.');
  retryLabel = input<string>('Retry');
  showRetry = input<boolean>(true);
  onRetry = output<void>();
}
