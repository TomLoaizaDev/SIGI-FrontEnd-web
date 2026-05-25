import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'solid';

@Component({
  selector: 'sigi-badge',
  standalone: true,
  imports: [CommonModule],
  template: `<span [class]="cls"><ng-content /></span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeComponent {
  @Input() variant: BadgeVariant = 'default';
  @Input() dot = false;
  @Input() solid = false;

  get cls(): string {
    return ['badge', this.variant !== 'default' ? this.variant : '', this.dot ? 'dot' : '', this.solid ? 'solid' : '']
      .filter(Boolean).join(' ');
  }
}
