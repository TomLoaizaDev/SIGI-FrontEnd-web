import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { CategoryService } from '../../../core/services/category.service';
import { StockService } from '../../../core/services/stock.service';
import { Product } from '../../../core/models/product.model';
import { StockEntryResponse } from '../../../core/models/stock.model';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'sigi-bodega-dashboard',
  standalone: true,
  imports: [CommonModule, KpiCardComponent, BadgeComponent, IconComponent, EmptyStateComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Bodega</h1>
          <p class="page-sub">Estado del inventario en tiempo real.</p>
        </div>
        <div class="page-actions">
          <button class="btn secondary" (click)="router.navigate(['/bodega/products'])">
            <sigi-icon name="package" /> Productos
          </button>
          <button class="btn primary" (click)="router.navigate(['/bodega/entry'])">
            <sigi-icon name="upload" /> Registrar entrada
          </button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:20px">
        <sigi-kpi label="Productos activos" icon="package" [value]="products().length" deltaLabel="en el catálogo" />
        <sigi-kpi label="Stock bajo" icon="alert" [value]="lowStock().length" deltaLabel="requieren reposición" />
        <sigi-kpi label="Unidades en stock" icon="upload"
                  [value]="totalUnits()" deltaLabel="total en bodega" />
        <sigi-kpi label="Categorías" icon="tag" [value]="catCount()" deltaLabel="activas" />
      </div>

      <div class="grid-21">
        <div class="card">
          <div class="card-head">
            <div>
              <h3 class="card-title">Productos con stock crítico</h3>
              <p class="card-sub">Reponer cuanto antes</p>
            </div>
            <button class="btn ghost sm" (click)="router.navigate(['/bodega/low-stock'])">
              Ver todos <sigi-icon name="arrow" />
            </button>
          </div>
          <div class="card-body flush">
            <div class="tbl-wrap">
              <table class="tbl">
                <thead><tr>
                  <th>Producto</th><th>Categoría</th><th class="num">Stock</th><th class="num">Mínimo</th><th></th>
                </tr></thead>
                <tbody>
                  <tr *ngFor="let p of lowStock()">
                    <td>
                      <div style="font-weight:500">{{ p.name }}</div>
                      <div class="mono" style="font-size:11px;color:var(--fg-muted)">{{ p.id }}</div>
                    </td>
                    <td><sigi-badge>{{ p.category?.name }}</sigi-badge></td>
                    <td class="num stock-low">{{ p.quantity }}</td>
                    <td class="num" style="color:var(--fg-muted)">{{ p.minimumStock }}</td>
                    <td>
                      <button class="btn secondary sm" (click)="goEntry(p)">
                        <sigi-icon name="upload" /> Ingresar
                      </button>
                    </td>
                  </tr>
                  <tr *ngIf="!lowStock().length">
                    <td colspan="5" style="padding:24px;text-align:center;color:var(--fg-muted)">
                      Sin productos con stock crítico
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="col">
          <div class="card">
            <div class="card-head">
              <h3 class="card-title">Últimas entradas</h3>
              <p class="card-sub">Movimientos recientes</p>
            </div>
            <div class="card-body flush">
              <ng-container *ngIf="recentEntries().length; else emptyEntries">
                <table class="tbl">
                  <thead><tr>
                    <th>Producto</th><th class="num">Ingresado</th><th class="num">Stock</th><th>Hora</th>
                  </tr></thead>
                  <tbody>
                    <tr *ngFor="let e of recentEntries()">
                      <td style="font-weight:500">{{ e.productName }}</td>
                      <td class="num" style="color:var(--c2);font-weight:600">+{{ e.enteredQuantity }}</td>
                      <td class="num" style="color:var(--fg-muted)">{{ e.resultingStock }}</td>
                      <td style="color:var(--fg-muted);font-size:12px">{{ e.date | date:'dd/MM HH:mm' }}</td>
                    </tr>
                  </tbody>
                </table>
              </ng-container>
              <ng-template #emptyEntries>
                <sigi-empty icon="upload" title="Sin entradas recientes"
                            sub="Las entradas registradas aparecerán aquí." />
              </ng-template>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><h3 class="card-title">Acceso rápido</h3></div>
            <div class="card-body">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <button class="btn secondary" (click)="router.navigate(['/bodega/entry'])">
                  <sigi-icon name="upload" /> Entrada
                </button>
                <button class="btn secondary" (click)="router.navigate(['/bodega/low-stock'])">
                  <sigi-icon name="alert" /> Stock bajo
                </button>
                <button class="btn secondary" (click)="router.navigate(['/bodega/products'])">
                  <sigi-icon name="package" /> Productos
                </button>
                <button class="btn secondary" (click)="router.navigate(['/bodega/categories'])">
                  <sigi-icon name="tag" /> Categorías
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class BodegaDashboardComponent implements OnInit {
  products      = signal<Product[]>([]);
  lowStock      = signal<Product[]>([]);
  recentEntries = signal<StockEntryResponse[]>([]);
  catCount      = signal(0);

  totalUnits = computed(() => this.products().reduce((s, p) => s + p.quantity, 0));

  constructor(
    public router: Router,
    private productService: ProductService,
    private categoryService: CategoryService,
    private stockService: StockService,
  ) {}

  ngOnInit() {
    this.productService.getAll().subscribe({ next: p => this.products.set(p), error: () => {} });
    this.productService.getLowStock().subscribe({ next: p => this.lowStock.set(p), error: () => {} });
    this.categoryService.getAll().subscribe({ next: c => this.catCount.set(c.length), error: () => {} });
    this.stockService.recentEntries(5).subscribe({ next: e => this.recentEntries.set(e), error: () => {} });
  }

  goEntry(p: Product) {
    this.router.navigate(['/bodega/entry'], { state: { product: p } });
  }
}
