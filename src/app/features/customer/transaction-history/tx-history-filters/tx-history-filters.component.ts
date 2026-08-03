import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

export type DatePreset = 'all' | '30days' | 'thisMonth' | 'custom';

@Component({
  selector: 'app-tx-history-filters',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './tx-history-filters.component.html',
  styleUrls: ['./tx-history-filters.component.scss'],
})
export class TxHistoryFiltersComponent {
  searchQuery = input<string>('');
  selectedType = input<'all' | 'income' | 'expense'>('all');
  datePreset = input<DatePreset>('all');
  startDate = input<string>('');
  endDate = input<string>('');

  searchQueryChange = output<string>();
  selectedTypeChange = output<'all' | 'income' | 'expense'>();
  datePresetChange = output<DatePreset>();
  startDateChange = output<string>();
  endDateChange = output<string>();
  exportCsv = output<void>();
  exportPdf = output<void>();
}
