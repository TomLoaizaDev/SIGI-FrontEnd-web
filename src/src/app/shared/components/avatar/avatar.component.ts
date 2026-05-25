import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'sigi-avatar',
  standalone: true,
  template: `<div [class]="cls" [style.background]="bg">{{ initials }}</div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarComponent {
  @Input() name = '?';
  @Input() size: 'sm' | 'lg' = 'sm';

  get initials(): string {
    return this.name.split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase() || '?';
  }

  get bg(): string {
    const h = [...this.name].reduce((s, c) => s + c.charCodeAt(0), 0) % 360;
    return `linear-gradient(135deg, hsl(${h} 60% 55%), hsl(${(h + 60) % 360} 60% 45%))`;
  }

  get cls(): string {
    return this.size === 'lg' ? 'avatar lg' : 'avatar';
  }
}
