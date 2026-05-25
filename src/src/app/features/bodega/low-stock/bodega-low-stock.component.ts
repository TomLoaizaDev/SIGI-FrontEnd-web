import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { SettingsService } from '../../../core/services/settings.service';
import { Product } from '../../../core/models/product.model';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'sigi-bodega-low-stock',
  standalone: true,
  imports: [CommonModule, KpiCardComponent, BadgeComponent, IconComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Stock bajo</h1>
          <p class="page-sub">{{ low().length }} productos requieren reposición.</p>
        </div>
        <div class="page-actions">
          <button class="btn primary" (click)="router.navigate(['/bodega/entry'])">
            <sigi-icon name="upload" /> Registrar entrada
          </button>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:16px">
        <sigi-kpi label="Productos críticos" icon="alert" [value]="low().length" />
        <sigi-kpi label="Unidades faltantes" [value]="missingUnits()" deltaLabel="para alcanzar mínimos" />
        <sigi-kpi label="Valor estimado" [value]="settings.formatCurrency(estimatedCost())" deltaLabel="costo de reposición" />
      </div>

      <div class="card">
        <div class="card-body flush">
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr>
                <th>Producto</th><th>Categoría</th>
                <th class="num">Stock</th><th class="num">Mínimo</th>
                <th class="num">Faltante</th><th>Última entrada</th><th></th>
              </tr></thead>
              <tbody>
                <tr *ngFor="let p of low()">
                  <td>
                    <div style="font-weight:500">{{ p.name }}</div>
                    <div class="mono" style="font-size:11px;color:var(--fg-muted)">{{ p.id }}</div>
                  </td>
                  <td><sigi-badge>{{ p.category?.name }}</sigi-badge></td>
                  <td class="num stock-low">{{ p.quantity }}</td>
                  <td class="num" style="color:var(--fg-muted)">{{ p.minimumStock }}</td>
                  <td class="num" style="font-weight:600">{{ p.minimumStock - p.quantity }}</td>
                  <td style="color:var(--fg-muted)">Hace 3 días</td>
                  <td>
                    <button class="btn primary sm" (click)="goEntry(p)">
                      <sigi-icon name="upload" /> Ingresar
                    </button>
                  </td>
                </tr>
                <tr *ngIf="!low().length">
                  <td colspan="7" style="padding:24px;text-align:center;color:var(--fg-muted)">
                    Sin productos con stock bajo — ¡todo en orden!
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class BodegaLowStockComponent implements OnInit {
  low = signal<Product[]>([]);
  missingUnits = computed(() => this.low().reduce((s, p) => s + (p.minimumStock - p.quantity), 0));
  estimatedCost = computed(() => this.low().reduce((s, p) => s + (p.minimumStock - p.quantity) * p.price, 0));

  constructor(public router: Router, private productService: ProductService, public settings: SettingsService) {}

  ngOnInit() {
    this.productService.getLowStock().subscribe({ next: p => this.low.set(p), error: () => {} });
  }

  goEntry(p: Product) {
    this.router.navigate(['/bodega/entry'], { state: { product: p } });
  }
}
