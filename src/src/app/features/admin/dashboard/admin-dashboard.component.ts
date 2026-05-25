import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { CategoryService } from '../../../core/services/category.service';
import { ReportService } from '../../../core/services/report.service';
import { SettingsService } from '../../../core/services/settings.service';
import { Product } from '../../../core/models/product.model';
import { TopProductItem } from '../../../core/models/report.model';
import { DailyReportResponse, WeeklyReportResponse } from '../../../core/models/report.model';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { BarChartComponent, ChartData } from '../../../shared/components/charts/bar-chart.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'sigi-admin-dashboard',
  standalone: true,
  imports: [CommonModule, KpiCardComponent, BadgeComponent, IconComponent, BarChartComponent, EmptyStateComponent, CurrencyFormatPipe],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Dashboard ejecutivo</h1>
          <p class="page-sub">Resumen general del negocio.</p>
        </div>
        <div class="page-actions">
          <button class="btn secondary" (click)="loadAll()"><sigi-icon name="refresh" /> Actualizar</button>
        </div>
      </div>

      <!-- Métricas operacionales -->
      <div class="grid-4" style="margin-bottom:16px">
        <sigi-kpi label="Unidades vendidas hoy" icon="cart"
                  [value]="daily()?.totalUnitsSold ?? '—'"
                  deltaLabel="unidades salidas hoy" />
        <sigi-kpi label="Entradas hoy" icon="upload"
                  [value]="daily()?.totalUnitsEntered ?? '—'"
                  deltaLabel="unidades ingresadas" />
        <sigi-kpi label="Alertas de stock" icon="alert"
                  [value]="alerts().length || '—'"
                  deltaLabel="requieren reposición" />
        <sigi-kpi label="Categorías" icon="package"
                  [value]="categories() || '—'"
                  deltaLabel="grupos de producto" />
      </div>

      <!-- Estado del catálogo de productos -->
      <div class="grid-3" style="margin-bottom:20px">
        <sigi-kpi label="Productos activos" icon="check"
                  [value]="activeProducts()"
                  [deltaLabel]="activeProducts() + ' disponibles para venta'" />
        <sigi-kpi label="Productos inactivos" icon="x"
                  [value]="inactiveProducts()"
                  [deltaLabel]="inactiveProducts() + ' fuera de catálogo'" />
        <sigi-kpi label="Productos totales" icon="package"
                  [value]="totalProducts()"
                  [deltaLabel]="alerts().length + ' con alerta de stock'" />
      </div>

      <div class="card" style="margin-bottom:20px">
        <div class="card-head">
          <div>
            <h3 class="card-title">Unidades vendidas — últimos 7 días</h3>
            <p class="card-sub">
              Total: {{ weekly() ? weeklyTotal() + ' unidades' : '—' }}
            </p>
          </div>
          <sigi-badge *ngIf="weekly()" variant="info" [dot]="true">{{ weekly()!.week }}</sigi-badge>
        </div>
        <div class="card-body">
          <sigi-bar-chart *ngIf="weeklyChart().length; else emptyChart"
                          [data]="weeklyChart()" color="var(--c2)" [moneyFormat]="false" />
          <ng-template #emptyChart>
            <sigi-empty icon="trending" title="Sin datos de ventas"
                        sub="No hay movimientos en los últimos 7 días." />
          </ng-template>
        </div>
      </div>

      <div class="grid-21">
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Top productos más vendidos</h3><p class="card-sub">Últimos 7 días</p></div>
          </div>
          <div class="card-body flush">
            <table *ngIf="topProducts().length; else emptyTop" class="tbl">
              <thead><tr>
                <th style="width:40px">#</th><th>Producto</th>
                <th class="num">Unidades</th><th class="num">Ingreso</th><th class="num">Δ</th>
              </tr></thead>
              <tbody>
                <tr *ngFor="let p of topProducts()">
                  <td style="color:var(--fg-muted);font-weight:600;font-variant-numeric:tabular-nums">{{ p.rank }}</td>
                  <td style="font-weight:500">{{ p.productName }}</td>
                  <td class="num">{{ p.unitsSold }}</td>
                  <td class="num" style="font-weight:500">{{ p.revenue | sigiCurrency }}</td>
                  <td class="num">
                    <ng-container *ngIf="p.trendPercent !== null; else noTrend">
                      <span [style.color]="p.trendDirection === 'up' ? 'var(--success)' : p.trendDirection === 'down' ? 'var(--danger)' : 'var(--fg-muted)'"
                            style="font-weight:500;display:inline-flex;align-items:center;gap:2px">
                        <sigi-icon [name]="p.trendDirection === 'up' ? 'trending' : 'trendingDown'" [size]="12" />
                        {{ p.trendPercent! >= 0 ? '+' : '' }}{{ p.trendPercent!.toFixed(1) }}%
                      </span>
                    </ng-container>
                    <ng-template #noTrend><span style="color:var(--fg-muted)">—</span></ng-template>
                  </td>
                </tr>
              </tbody>
            </table>
            <ng-template #emptyTop>
              <sigi-empty icon="package" title="Sin ventas registradas"
                          sub="Los productos más vendidos aparecerán aquí." />
            </ng-template>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <h3 class="card-title">Alertas de inventario</h3>
              <p class="card-sub">{{ alerts().length }} productos en estado crítico</p>
            </div>
            <button class="btn ghost sm" (click)="router.navigate(['/bodega/low-stock'])">
              Ver todos <sigi-icon name="arrow" />
            </button>
          </div>
          <div class="card-body">
            <div *ngIf="alerts().length; else emptyAlerts"
                 style="display:flex;flex-direction:column;gap:10px">
              <div *ngFor="let a of alerts()"
                   style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--border-soft)">
                <div style="width:30px;height:30px;border-radius:6px;background:var(--danger-bg);color:var(--danger);display:grid;place-items:center">
                  <sigi-icon name="alert" [size]="13" />
                </div>
                <div style="flex:1;min-width:0">
                  <div style="font-weight:500;font-size:13px">{{ a.name }}</div>
                  <div style="font-size:11px;color:var(--fg-muted)">{{ a.category?.name }}</div>
                </div>
                <sigi-badge variant="danger" [dot]="true">{{ a.quantity }} / {{ a.minimumStock }}</sigi-badge>
              </div>
            </div>
            <ng-template #emptyAlerts>
              <sigi-empty icon="check" title="Sin alertas" sub="Todo el inventario está en orden." />
            </ng-template>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  daily       = signal<DailyReportResponse | null>(null);
  weekly      = signal<WeeklyReportResponse | null>(null);
  topProducts = signal<TopProductItem[]>([]);
  alerts      = signal<Product[]>([]);
  products    = signal<Product[]>([]);
  categories  = signal<number>(0);

  activeProducts   = computed(() => this.products().filter(p => p.available).length);
  inactiveProducts = computed(() => this.products().filter(p => !p.available).length);
  totalProducts    = computed(() => this.products().length);

  weeklyChart = signal<ChartData[]>([]);

  constructor(
    public router: Router,
    private productService: ProductService,
    private categoryService: CategoryService,
    private reportService: ReportService,
    public settings: SettingsService,
  ) {}

  weeklyTotal(): number {
    return this.weeklyChart().reduce((s, d) => s + d.value, 0);
  }

  ngOnInit() { this.loadAll(); }

  loadAll() {
    this.reportService.daily().subscribe({
      next: d => this.daily.set(d),
      error: () => this.daily.set(null),
    });

    this.reportService.weekly().subscribe({
      next: w => {
        this.weekly.set(w);
        this.weeklyChart.set(
          (w.dailyMovements ?? []).map(d => ({
            label: new Date(d.day).toLocaleDateString('es-CO', { weekday: 'short' }),
            value: d.unitsSold,
          }))
        );
      },
      error: () => { this.weekly.set(null); this.weeklyChart.set([]); },
    });

    this.reportService.topProducts(7, 5).subscribe({
      next: res => this.topProducts.set(res.items ?? []),
      error: () => this.topProducts.set([]),
    });

    this.productService.getLowStock().subscribe({
      next: p => this.alerts.set(p),
      error: () => this.alerts.set([]),
    });

    this.productService.getAll().subscribe({
      next: p => this.products.set(p),
      error: () => this.products.set([]),
    });

    this.categoryService.getAll().subscribe({
      next: c => this.categories.set(c.length),
      error: () => this.categories.set(0),
    });
  }
}
