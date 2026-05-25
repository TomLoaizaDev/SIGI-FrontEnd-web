import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';
import { SparklineComponent } from '../sparkline/sparkline.component';

@Component({
  selector: 'sigi-kpi',
  standalone: true,
  imports: [CommonModule, IconComponent, SparklineComponent],
  template: `
    <div class="kpi">
      <div class="kpi-lbl">
        <sigi-icon *ngIf="icon" [name]="icon" [size]="14" />
        {{ label }}
      </div>
      <div class="kpi-val">
        {{ value }}<span *ngIf="unit" class="unit">{{ unit }}</span>
      </div>
      <div class="kpi-foot">
        <span *ngIf="delta != null" class="kpi-delta" [class.up]="delta >= 0" [class.down]="delta < 0">
          <sigi-icon [name]="delta >= 0 ? 'trending' : 'trendingDown'" [size]="13" />
          {{ delta >= 0 ? '+' : '' }}{{ delta }}%
        </span>
        <span *ngIf="deltaLabel">{{ deltaLabel }}</span>
      </div>
      <div *ngIf="spark?.length" class="kpi-spark">
        <sigi-sparkline [data]="spark!" [color]="sparkColor" />
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiCardComponent {
  @Input() label = '';
  @Input() value: string | number = '';
  @Input() unit?: string;
  @Input() icon?: string;
  @Input() delta?: number;
  @Input() deltaLabel?: string;
  @Input() spark?: number[];
  @Input() sparkColor = 'var(--c1)';
}
