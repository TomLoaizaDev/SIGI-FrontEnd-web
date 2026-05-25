import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { SaleService } from '../../../core/services/sale.service';
import { SettingsService } from '../../../core/services/settings.service';
import { Product } from '../../../core/models/product.model';
import { SellerTransactionRow, SalesSummaryResponse } from '../../../core/models/sale.model';
import { AuthService } from '../../../core/services/auth.service';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'sigi-vendedor-dashboard',
  standalone: true,
  imports: [CommonModule, KpiCardComponent, BadgeComponent, IconComponent, EmptyStateComponent, CurrencyFormatPipe],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Bienvenido, {{ firstName }}</h1>
          <p class="page-sub">Resumen de tu jornada de hoy.</p>
        </div>
        <div class="page-actions">
          <button class="btn secondary" (click)="router.navigate(['/vendedor/stock'])">
            <sigi-icon name="package" /> Consultar stock
          </button>
          <button class="btn primary" (click)="router.navigate(['/vendedor/sell'])">
            <sigi-icon name="plus" /> Nueva venta
          </button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:20px">
        <sigi-kpi label="Ventas del día" icon="cart"
                  [value]="summary()?.totalTransactions ?? '—'"
                  [deltaLabel]="summary() ? summary()!.totalUnits + ' unidades vendidas' : 'Sin datos aún'" />
        <sigi-kpi label="Total facturado" icon="trending"
                  [value]="summary() ? settings.formatCurrency(summary()!.totalAmount) : '—'"
                  [deltaLabel]="summary() ? summary()!.totalTransactions + ' transacciones' : ''" />
        <sigi-kpi label="Stock bajo" icon="alert" [value]="lowStockCount()" deltaLabel="productos en alerta" />
        <sigi-kpi label="Promedio por venta" icon="receipt"
                  [value]="avgTicket()" deltaLabel="por transacción hoy" />
      </div>

      <div class="grid-21">
        <div class="card">
          <div class="card-head">
            <div>
              <h3 class="card-title">Mis últimas ventas</h3>
              <p class="card-sub">Movimientos registrados en tu turno</p>
            </div>
            <button class="btn ghost sm" (click)="router.navigate(['/vendedor/history'])">Ver todo</button>
          </div>
          <div class="card-body flush">
            <div *ngIf="recentSales().length; else emptyRecent" class="tbl-wrap">
              <table class="tbl">
                <thead><tr>
                  <th>Folio</th><th>Hora</th><th>Productos</th>
                  <th class="num">Cant.</th><th class="num">Total</th>
                </tr></thead>
                <tbody>
                  <tr *ngFor="let s of recentSales()">
                    <td class="mono" style="color:var(--fg-muted)">{{ s.folio }}</td>
                    <td>{{ s.date | date:'HH:mm' }}</td>
                    <td>
                      {{ s.items.length === 1 ? s.items[0].productName : s.items.length + ' productos' }}
                    </td>
                    <td class="num">{{ s.totalQuantity }}</td>
                    <td class="num" style="font-weight:600">{{ s.totalAmount | sigiCurrency }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #emptyRecent>
              <sigi-empty icon="receipt" title="Sin ventas aún"
                          sub="Las ventas que registres aparecerán aquí." />
            </ng-template>
          </div>
        </div>

        <div class="col">
          <div class="card">
            <div class="card-head">
              <div>
                <h3 class="card-title">Productos en alerta</h3>
                <p class="card-sub">Stock por debajo del mínimo</p>
              </div>
            </div>
            <div class="card-body">
              <div *ngIf="lowStockProducts().length; else emptyAlerts"
                   style="display:flex;flex-direction:column;gap:12px">
                <div *ngFor="let p of lowStockProducts().slice(0,4)" style="display:flex;align-items:center;gap:10px">
                  <div style="flex:1;min-width:0">
                    <div style="font-weight:500;font-size:13px">{{ p.name }}</div>
                    <div style="font-size:11px;color:var(--fg-muted)">{{ p.category?.name }}</div>
                  </div>
                  <sigi-badge variant="danger" [dot]="true">{{ p.quantity }} / {{ p.minimumStock }}</sigi-badge>
                </div>
                <button class="btn ghost sm" (click)="router.navigate(['/vendedor/stock'])">
                  Ver todos <sigi-icon name="arrow" />
                </button>
              </div>
              <ng-template #emptyAlerts>
                <sigi-empty icon="check" title="Stock en orden" sub="No hay productos en alerta." />
              </ng-template>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><h3 class="card-title">Acceso rápido</h3></div>
            <div class="card-body">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <button class="btn secondary" (click)="router.navigate(['/vendedor/sell'])">
                  <sigi-icon name="plus" /> Venta
                </button>
                <button class="btn secondary" (click)="router.navigate(['/vendedor/stock'])">
                  <sigi-icon name="search" /> Stock
                </button>
                <button class="btn secondary" (click)="router.navigate(['/vendedor/history'])">
                  <sigi-icon name="receipt" /> Historial
                </button>
                <button class="btn secondary" (click)="router.navigate(['/vendedor/stock'])">
                  <sigi-icon name="bell" /> Alertas
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class VendedorDashboardComponent implements OnInit, OnDestroy {
  lowStockProducts = signal<Product[]>([]);
  lowStockCount    = signal(0);
  recentSales      = signal<SellerTransactionRow[]>([]);
  summary          = signal<SalesSummaryResponse | null>(null);

  private refreshInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    public router: Router,
    private productService: ProductService,
    private saleService: SaleService,
    public auth: AuthService,
    public settings: SettingsService,
  ) {}

  get firstName(): string {
    return this.auth.user()?.name.split(' ')[0] ?? 'Usuario';
  }

  avgTicket(): string {
    const s = this.summary();
    if (!s || s.totalTransactions === 0) return '—';
    return this.settings.formatCurrency(s.totalAmount / s.totalTransactions);
  }

  ngOnInit() {
    this.refresh();
    this.refreshInterval = setInterval(() => this.refresh(), 60_000);
  }

  ngOnDestroy() {
    if (this.refreshInterval) clearInterval(this.refreshInterval);
  }

  private refresh() {
    this.productService.getLowStock().subscribe({
      next: products => { this.lowStockProducts.set(products); this.lowStockCount.set(products.length); },
      error: () => {},
    });

    this.saleService.recentSales(6).subscribe({
      next: rows => this.recentSales.set(rows),
      error: () => {},
    });

    this.saleService.salesHistory({ date: 'today' }).subscribe({
      next: res => this.summary.set(res.summary),
      error: () => {},
    });
  }
}
