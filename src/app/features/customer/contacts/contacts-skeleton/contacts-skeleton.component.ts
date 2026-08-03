import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-contacts-skeleton',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './contacts-skeleton.component.html',
  styleUrl: './contacts-skeleton.component.scss',
})
export class ContactsSkeleton {}
