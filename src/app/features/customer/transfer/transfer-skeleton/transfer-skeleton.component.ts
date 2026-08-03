import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-transfer-skeleton',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './transfer-skeleton.component.html',
  styleUrl: './transfer-skeleton.component.scss',
})
export class TransferSkeleton {}
