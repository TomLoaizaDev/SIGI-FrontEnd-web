import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { Product } from '../../../core/models/product.model';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'sigi-vendedor-stock',
  standalone: true,
  imports: [CommonModule, FormsModule, BadgeComponent, IconComponent, EmptyStateComponent, CurrencyFormatPipe],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Consultar stock</h1>
          <p class="page-sub">Verifica disponibilidad antes de registrar una venta.</p>
        </div>
        <div class="page-actions">
          <button class="btn primary" (click)="router.navigate(['/vendedor/sell'])">
            <sigi-icon name="plus" /> Nueva venta
          </button>
        </div>
      </div>

      <div class="row" style="margin-bottom:16px">
        <div style="flex:1;min-width:220px">
          <div class="input-group">
            <sigi-icon name="search" />
            <input class="input" [ngModel]="q()" (ngModelChange)="q.set($event)" placeholder="Buscar por nombre o código…" />
          </div>
        </div>
        <select class="select" [ngModel]="catFilter()" (ngModelChange)="catFilter.set($event)" style="width:200px">
          <option value="">Todas las categorías</option>
          <option *ngFor="let c of categories()" [value]="c">{{ c }}</option>
        </select>
      </div>

      <div class="grid-21">
        <div class="card">
          <div class="card-head">
            <p class="card-sub">{{ filtered().length }} productos</p>
          </div>
          <div class="card-body flush">
            <div class="tbl-wrap">
              <table class="tbl">
                <thead><tr>
                  <th>Producto</th><th>Categoría</th>
                  <th class="num">Precio</th><th class="num">Disponible</th><th>Estado</th>
                </tr></thead>
                <tbody>
                  <tr *ngFor="let p of filtered()" (click)="selected.set(p)"
                      style="cursor:pointer"
                      [style.background]="selected()?.id === p.id ? 'var(--bg-active)' : ''">
                    <td>
                      <div style="font-weight:500">{{ p.name }}</div>
                      <div class="mono" style="font-size:11px;color:var(--fg-muted)">{{ p.id }}</div>
                    </td>
                    <td><sigi-badge>{{ p.category?.name }}</sigi-badge></td>
                    <td class="num" style="font-weight:500">{{ p.price | sigiCurrency }}</td>
                    <td class="num" [class.stock-low]="p.quantity <= p.minimumStock">{{ p.quantity }}</td>
                    <td>
                      <sigi-badge [variant]="p.quantity <= p.minimumStock ? 'danger' : 'success'" [dot]="true">
                        {{ p.quantity <= p.minimumStock ? 'Stock bajo' : 'Disponible' }}
                      </sigi-badge>
                    </td>
                  </tr>
                  <tr *ngIf="!filtered().length">
                    <td colspan="5">
                      <sigi-empty title="Sin resultados" sub="Prueba con otro nombre o categoría." />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="col">
          <div class="card" *ngIf="selected() as p; else noSelection">
            <div class="card-head">
              <div>
                <h3 class="card-title">Detalle de producto</h3>
                <p class="card-sub">{{ p.id }}</p>
              </div>
            </div>
            <div class="card-body">
              <div style="display:flex;flex-direction:column;gap:14px">
                <div>
                  <div style="font-size:18px;font-weight:600">{{ p.name }}</div>
                  <div style="color:var(--fg-muted);font-size:13px">{{ p.category?.name }}</div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                  <div style="padding:12px;background:var(--bg-soft);border-radius:8px">
                    <div style="font-size:11px;color:var(--fg-muted);text-transform:uppercase;letter-spacing:.04em">Precio</div>
                    <div style="font-size:18px;font-weight:600">{{ p.price | sigiCurrency }}</div>
                  </div>
                  <div style="padding:12px;background:var(--bg-soft);border-radius:8px">
                    <div style="font-size:11px;color:var(--fg-muted);text-transform:uppercase;letter-spacing:.04em">Disponible</div>
                    <div style="font-size:18px;font-weight:600" [class.stock-low]="p.quantity <= p.minimumStock">{{ p.quantity }}</div>
                  </div>
                </div>
                <div style="font-size:13px;color:var(--fg-muted)">
                  <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border-soft)">
                    <span>Stock mínimo</span><span style="color:var(--fg)">{{ p.minimumStock }} u.</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;padding:6px 0">
                    <span>Estado</span>
                    <sigi-badge [variant]="p.quantity <= p.minimumStock ? 'danger' : 'success'" [dot]="true">
                      {{ p.quantity <= p.minimumStock ? 'Stock bajo' : 'OK' }}
                    </sigi-badge>
                  </div>
                </div>
                <button class="btn primary block" (click)="sellProduct(p)">
                  <sigi-icon name="cart" /> Vender este producto
                </button>
              </div>
            </div>
          </div>
          <ng-template #noSelection>
            <div class="card">
              <div class="card-head"><h3 class="card-title">Detalle</h3></div>
              <div class="card-body">
                <sigi-empty icon="package" title="Selecciona un producto" sub="Toca una fila para ver el detalle." />
              </div>
            </div>
          </ng-template>
        </div>
      </div>
    </div>
  `,
})
export class VendedorStockComponent implements OnInit {
  products = signal<Product[]>([]);
  selected = signal<Product | null>(null);
  q         = signal('');
  catFilter = signal('');

  categories = computed(() => [...new Set(this.products().map(p => p.category?.name).filter(Boolean) as string[])]);
  filtered   = computed(() => {
    const q   = this.q().toLowerCase();
    const cat = this.catFilter();
    return this.products().filter(p =>
      (!cat || p.category?.name === cat) &&
      (!q   || p.name.toLowerCase().includes(q))
    );
  });

  constructor(public router: Router, private productService: ProductService) {}

  ngOnInit() {
    this.productService.getAll().subscribe({
      next: products => this.products.set(products),
      error: () => {},
    });
  }

  sellProduct(p: Product) {
    this.router.navigate(['/vendedor/sell'], { state: { product: p } });
  }
}
