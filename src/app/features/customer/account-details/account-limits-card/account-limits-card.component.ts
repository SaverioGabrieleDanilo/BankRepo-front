import { Component, input, output, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AccountLimits } from '../../../../core/bank-account/models/bank-account-admin.model';
import { usagePercent } from '../../../../shared/utils';

@Component({
  selector: 'app-account-limits-card',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './account-limits-card.component.html',
  styleUrls: ['./account-limits-card.component.scss']
})
export class AccountLimitsCard {
  limits = input<AccountLimits | null>(null);
  isLoading = input<boolean>(false);
  accountId = input<number | null>(null);

  retry = output<void>();

  dailyUsagePercent = computed(() =>
    usagePercent(this.limits()?.dailyWithdrawalUsed ?? 0, this.limits()?.dailyWithdrawalLimit ?? 0)
  );

  monthlyUsagePercent = computed(() =>
    usagePercent(this.limits()?.monthlyTransferUsed ?? 0, this.limits()?.monthlyTransferLimit ?? 0)
  );

  onRetry(): void {
    this.retry.emit();
  }
}
