import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'sigi-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="open" class="modal-bg" (click)="close.emit()">
      <div class="modal" [class.lg]="size === 'lg'" (click)="$event.stopPropagation()">
        <div class="modal-head">
          <h3>{{ title }}</h3>
          <p *ngIf="sub">{{ sub }}</p>
        </div>
        <div class="modal-body">
          <ng-content />
        </div>
        <div *ngIf="hasFooter" class="modal-foot">
          <ng-content select="[slot=footer]" />
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() sub?: string;
  @Input() size: 'sm' | 'lg' = 'sm';
  @Input() hasFooter = true;
  @Output() close = new EventEmitter<void>();
}
