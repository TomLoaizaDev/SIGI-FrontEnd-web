import {
  Directive, ElementRef, HostListener, Input,
  OnDestroy, TemplateRef, ViewContainerRef,
} from '@angular/core';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';

/**
 * Directiva reutilizable para menús contextuales via CDK Overlay.
 * El panel se renderiza en el cdk-overlay-container (fuera de cualquier
 * overflow:hidden) y se posiciona automáticamente pegado al trigger.
 *
 * Uso:
 *   <button [sigiMenuTrigger]="tpl"><sigi-icon name="more"/></button>
 *   <ng-template #tpl let-close>
 *     <button (click)="doSomething(); close()">Acción</button>
 *   </ng-template>
 *
 * El contexto $implicit expone la función close() para cerrar el panel
 * desde dentro de los ítems del menú.
 */
@Directive({
  selector: '[sigiMenuTrigger]',
  standalone: true,
  exportAs: 'sigiMenuTrigger',
})
export class MenuTriggerDirective implements OnDestroy {
  @Input('sigiMenuTrigger') template!: TemplateRef<{ $implicit: () => void }>;

  private ref: OverlayRef | null = null;

  constructor(
    private overlay: Overlay,
    private el: ElementRef<HTMLElement>,
    private vcr: ViewContainerRef,
  ) {}

  @HostListener('click', ['$event'])
  onClick(e: Event): void {
    e.stopPropagation();
    this.ref?.hasAttached() ? this.close() : this.open();
  }

  open(): void {
    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(this.el)
      .withPositions([
        // Preferido: abre hacia abajo alineado a la derecha del trigger
        { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top',    offsetY: 4 },
        // Fallback: abre hacia arriba si no hay espacio abajo
        { originX: 'end', originY: 'top',    overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
      ]);

    this.ref = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
    });

    this.ref.backdropClick().subscribe(() => this.close());

    this.ref.attach(
      new TemplatePortal(this.template, this.vcr, { $implicit: () => this.close() }),
    );
  }

  close(): void {
    if (this.ref) {
      this.ref.detach();
      this.ref.dispose();
      this.ref = null;
    }
  }

  ngOnDestroy(): void {
    this.close();
  }
}
