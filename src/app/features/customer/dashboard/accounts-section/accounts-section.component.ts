import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Account, AccountCard } from '../account-card/account-card.component';

@Component({
  selector: 'app-accounts-section',
  standalone: true,
  imports: [RouterLink, TranslatePipe, AccountCard],
  templateUrl: './accounts-section.component.html',
  styleUrls: ['./accounts-section.component.scss'],
})
export class AccountsSection {
  accounts = input<Account[]>([]);
}
