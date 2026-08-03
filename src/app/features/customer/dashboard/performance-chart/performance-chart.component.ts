import { Component, computed, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

type ChartRange = '1D' | '1W' | '1M';

@Component({
  selector: 'app-performance-chart',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './performance-chart.component.html',
  styleUrls: ['./performance-chart.component.scss'],
})
export class PerformanceChart {
  // --- "Portfolio Performance" chart (placeholder, pending real history data) ---
  private readonly chartDataByRange: Record<ChartRange, number[]> = {
    '1D': [40, 55, 45, 60, 50, 70, 65],
    '1W': [35, 50, 42, 68, 58, 90, 78],
    '1M': [30, 45, 55, 40, 65, 60, 85],
  };

  chartRanges: ChartRange[] = ['1D', '1W', '1M'];
  selectedRange = signal<ChartRange>('1W');
  chartBars = computed(() => this.chartDataByRange[this.selectedRange()]);

  selectRange(range: ChartRange): void {
    this.selectedRange.set(range);
  }
}
