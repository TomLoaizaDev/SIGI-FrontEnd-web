import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'sigi-stepper',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="stepper">
      <button type="button" (click)="set(value - 1)" [disabled]="value <= min">
        <sigi-icon name="minus" [size]="12" />
      </button>
      <input type="number" [ngModel]="value" (ngModelChange)="set($event)" [min]="min" [max]="max" />
      <button type="button" (click)="set(value + 1)" [disabled]="value >= max">
        <sigi-icon name="plus" [size]="12" />
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StepperComponent {
  @Input() value = 1;
  @Input() min = 0;
  @Input() max = Infinity;
  @Output() valueChange = new EventEmitter<number>();

  set(v: number) {
    const clamped = Math.max(this.min, Math.min(this.max, v || 0));
    this.valueChange.emit(clamped);
  }
}
