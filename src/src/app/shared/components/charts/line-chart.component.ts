import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartData } from './bar-chart.component';

@Component({
  selector: 'sigi-line-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="position:relative">
      <svg viewBox="0 0 700 180" width="100%" height="180" preserveAspectRatio="none" style="display:block">
        <defs>
          <linearGradient id="line-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" [attr.stop-color]="color" stop-opacity="0.2" />
            <stop offset="100%" [attr.stop-color]="color" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path [attr.d]="areaPath" fill="url(#line-grad)" />
        <path [attr.d]="linePath" fill="none" [attr.stroke]="color" stroke-width="2" stroke-linejoin="round" />
        <ng-container *ngFor="let pt of points; let i = index">
          <circle [attr.cx]="pt[0]" [attr.cy]="pt[1]" r="4" [attr.fill]="color" />
        </ng-container>
      </svg>
      <div style="display:flex;justify-content:space-between;margin-top:6px;padding:0 4px">
        <span *ngFor="let d of data" style="font-size:11px;color:var(--fg-muted)">{{ d.label }}</span>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineChartComponent {
  @Input() data: ChartData[] = [];
  @Input() color = 'var(--c2)';
  @Input() moneyFormat = false;

  get max(): number { return Math.max(...this.data.map(d => d.value), 1); }

  get points(): [number, number][] {
    return this.data.map((d, i) => [
      (i / (this.data.length - 1)) * 680 + 10,
      160 - ((d.value / this.max) * 140),
    ]);
  }

  get linePath(): string {
    return 'M ' + this.points.map(p => p.join(' ')).join(' L ');
  }

  get areaPath(): string {
    const pts = this.points;
    return `${this.linePath} L ${pts[pts.length - 1][0]} 160 L 10 160 Z`;
  }
}
