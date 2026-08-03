import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

interface QuickContact {
  name: string;
  initials: string;
}

@Component({
  selector: 'app-quick-send',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './quick-send.component.html',
  styleUrls: ['./quick-send.component.scss'],
})
export class QuickSend {
  // --- "Quick Send" (placeholder, links to the real transfer flow) ---
  quickContacts: QuickContact[] = [
    { name: 'Sara', initials: 'SA' },
    { name: 'Marco', initials: 'MA' },
    { name: 'Elena', initials: 'EL' },
  ];
}
