import { Component, Input, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'sigi-sparkline',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg [attr.viewBox]="'0 0 100 36'" width="100%" height="36" preserveAspectRatio="none">
      <defs>
        <linearGradient id="spk-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" [attr.stop-color]="color" stop-opacity="0.18" />
          <stop offset="100%" [attr.stop-color]="color" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path [attr.d]="areaPath" fill="url(#spk-grad)" />
      <path [attr.d]="linePath" fill="none" [attr.stroke]="color" stroke-width="1.3" />
    </svg>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SparklineComponent {
  @Input() data: number[] = [];
  @Input() color = 'var(--c1)';

  get points(): [number, number][] {
    if (!this.data.length) return [];
    const min = Math.min(...this.data);
    const max = Math.max(...this.data);
    const range = max - min || 1;
    return this.data.map((v, i) => [
      (i / (this.data.length - 1)) * 100,
      36 - ((v - min) / range) * 36 * 0.8 - 4,
    ]);
  }

  get linePath(): string {
    const pts = this.points;
    if (!pts.length) return '';
    return 'M ' + pts.map(p => p.join(' ')).join(' L ');
  }

  get areaPath(): string {
    const line = this.linePath;
    if (!line) return '';
    const pts = this.points;
    return `${line} L ${pts[pts.length - 1][0]} 36 L 0 36 Z`;
  }
}
