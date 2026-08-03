import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Transaction } from '../../../../core/transaction/models/transaction.model';
import { ActivityItem } from '../activity-item/activity-item.component';

@Component({
  selector: 'app-activity-section',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ActivityItem],
  templateUrl: './activity-section.component.html',
  styleUrls: ['./activity-section.component.scss'],
})
export class ActivitySection {
  transactions = input<Transaction[]>([]);
  isLoading = input<boolean>(false);
  hasError = input<boolean>(false);

  retry = output<void>();
}
