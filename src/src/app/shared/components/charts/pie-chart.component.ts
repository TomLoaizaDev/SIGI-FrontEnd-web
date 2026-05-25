import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface PieData { label: string; value: number; color?: string; }

const PALETTE = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];

@Component({
  selector: 'sigi-pie-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
      <svg width="140" height="140" viewBox="-1 -1 2 2" style="flex-shrink:0">
        <path *ngFor="let s of slices; let i = index"
              [attr.d]="s.d" [attr.fill]="s.color" stroke="var(--bg)" stroke-width="0.02" />
        <circle cx="0" cy="0" r="0.6" fill="var(--bg)" />
      </svg>
      <div style="flex:1;display:flex;flex-direction:column;gap:8px">
        <div *ngFor="let s of slices; let i = index" style="display:flex;align-items:center;gap:8px">
          <div style="width:10px;height:10px;border-radius:2px;flex-shrink:0" [style.background]="s.color"></div>
          <span style="font-size:12px;color:var(--fg-muted);flex:1">{{ s.label }}</span>
          <span style="font-size:12px;font-weight:500;font-variant-numeric:tabular-nums">{{ s.pct }}%</span>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PieChartComponent {
  @Input() data: PieData[] = [];

  get total(): number { return this.data.reduce((s, d) => s + d.value, 0) || 1; }

  get slices() {
    let cumAngle = -Math.PI / 2;
    return this.data.map((d, i) => {
      const angle = (d.value / this.total) * 2 * Math.PI;
      const x1 = Math.cos(cumAngle);
      const y1 = Math.sin(cumAngle);
      cumAngle += angle;
      const x2 = Math.cos(cumAngle);
      const y2 = Math.sin(cumAngle);
      const large = angle > Math.PI ? 1 : 0;
      const path = `M 0 0 L ${x1} ${y1} A 1 1 0 ${large} 1 ${x2} ${y2} Z`;
      return { d: path, color: d.color ?? PALETTE[i % PALETTE.length], label: d.label, pct: Math.round((d.value / this.total) * 100) };
    });
  }
}
