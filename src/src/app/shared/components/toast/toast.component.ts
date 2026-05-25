import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'sigi-toast',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="toast-wrap">
      <div *ngFor="let t of toast.toasts()" class="toast" [class]="t.kind">
        <sigi-icon [name]="t.kind === 'success' ? 'check' : 'alert'" [size]="16" />
        <span>{{ t.msg }}</span>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {
  constructor(public toast: ToastService) {}
}
