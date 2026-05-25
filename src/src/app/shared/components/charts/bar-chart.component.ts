import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ChartData { label: string; value: number; }

@Component({
  selector: 'sigi-bar-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="position:relative;height:200px;display:flex;align-items:flex-end;gap:6px;padding:0 4px 28px;">
      <ng-container *ngFor="let d of data; let i = index">
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end;position:relative"
             (mouseenter)="hover=i" (mouseleave)="hover=-1">
          <div *ngIf="hover===i" style="position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);
               background:var(--fg);color:var(--bg);font-size:11px;padding:3px 7px;border-radius:4px;white-space:nowrap;z-index:10">
            {{ moneyFormat ? '$' : '' }}{{ d.value.toLocaleString() }}
          </div>
          <div [style.height.%]="pct(d.value)"
               [style.background]="color"
               [style.opacity]="hover===i ? 1 : .85"
               style="width:100%;border-radius:3px 3px 0 0;min-height:2px;transition:opacity .12s">
          </div>
          <div style="position:absolute;bottom:0;font-size:10px;color:var(--fg-muted);white-space:nowrap">{{ d.label }}</div>
        </div>
      </ng-container>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChartComponent {
  @Input() data: ChartData[] = [];
  @Input() color = 'var(--c2)';
  @Input() moneyFormat = false;

  hover = -1;

  get max(): number { return Math.max(...this.data.map(d => d.value), 1); }
  pct(v: number): number { return Math.round((v / this.max) * 90); }
}
