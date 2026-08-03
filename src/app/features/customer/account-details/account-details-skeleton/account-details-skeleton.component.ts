import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-account-details-skeleton',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './account-details-skeleton.component.html',
  styleUrl: './account-details-skeleton.component.scss',
})
export class AccountDetailsSkeleton {}
