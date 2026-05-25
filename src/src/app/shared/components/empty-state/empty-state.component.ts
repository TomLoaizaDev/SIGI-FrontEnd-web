import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'sigi-empty',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="empty-state">
      <sigi-icon [name]="icon" [size]="28" />
      <div>
        <div style="color:var(--fg);font-weight:500;margin-bottom:2px">{{ title }}</div>
        @if (sub) {<div style="font-size:var(--text-sm)">{{ sub }}</div>}
      </div>
      <ng-content />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  @Input() icon = 'box';
  @Input() title = '';
  @Input() sub?: string;
}
