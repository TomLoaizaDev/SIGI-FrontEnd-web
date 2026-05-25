import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../../core/services/report.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  DailyReportResponse, WeeklyReportResponse, MonthlyReportResponse, MovementDetail,
  InventoryValueResponse, StockRotationResponse, StockRotationItem,
  ProductActivityResponse, ProductActivityEvent, ProductActivityAction,
  OperatorActivityResponse, RotationClassification,
} from '../../../core/models/report.model';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { BadgeComponent, BadgeVariant } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { BarChartComponent, ChartData } from '../../../shared/components/charts/bar-chart.component';
import { LineChartComponent } from '../../../shared/components/charts/line-chart.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

type ReportType = 'daily' | 'weekly' | 'monthly' | 'inventory' | 'rotation' | 'activity' | 'operators';

interface Tab { id: ReportType; label: string; icon: string; }

const TABS: Tab[] = [
  { id: 'daily',     label: 'Diario',          icon: 'cal'      },
  { id: 'weekly',    label: 'Semanal',          icon: 'trending' },
  { id: 'monthly',   label: 'Mensual',          icon: 'chart'    },
  { id: 'inventory', label: 'Inventario',       icon: 'box'      },
  { id: 'rotation',  label: 'Rotación',         icon: 'refresh'  },
  { id: 'activity',  label: 'Actividad',        icon: 'receipt'  },
  { id: 'operators', label: 'Operadores',       icon: 'users'    },
];

@Component({
  selector: 'sigi-admin-reports',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    KpiCardComponent, BadgeComponent, IconComponent,
    BarChartComponent, LineChartComponent,
    EmptyStateComponent, CurrencyFormatPipe,
  ],
  template: `
    <div class="page">

      <!-- ── Cabecera ──────────────────────────────────────────────── -->
      <div class="page-head">
        <div>
          <h1 class="page-title">Reportes</h1>
          <p class="page-sub">{{ periodLabel }}</p>
        </div>
        <div class="page-actions">
          <button *ngIf="canExportPdf()" class="btn secondary"
                  [disabled]="exporting()" (click)="exportPdf()">
            <sigi-icon name="download" />
            {{ exporting() ? 'Generando…' : 'Exportar PDF' }}
          </button>
        </div>
      </div>

      <!-- ── Barra de tipos ─────────────────────────────────────────── -->
      <div style="display:flex;overflow-x:auto;border-bottom:2px solid var(--border-soft);
                  margin-bottom:20px;gap:0">
        <button *ngFor="let t of tabs" (click)="setType(t.id)"
                style="display:flex;align-items:center;gap:6px;padding:10px 18px;
                       border:0;background:transparent;cursor:pointer;white-space:nowrap;
                       font-size:13px;font-weight:500;border-bottom:2px solid;
                       margin-bottom:-2px;flex-shrink:0;transition:color .15s"
                [style.border-bottom-color]="reportType() === t.id ? 'var(--c1)' : 'transparent'"
                [style.color]="reportType() === t.id ? 'var(--c1)' : 'var(--fg-muted)'">
          <sigi-icon [name]="t.icon" [size]="14" />
          {{ t.label }}
        </button>
      </div>

      <!-- ── Controles de fecha / filtros ───────────────────────────── -->
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:20px">

        <!-- Diario -->
        <ng-container *ngIf="reportType() === 'daily'">
          <input class="input" type="date" [(ngModel)]="date" (change)="load()" style="width:180px" />
        </ng-container>

        <!-- Semanal -->
        <ng-container *ngIf="reportType() === 'weekly'">
          <input class="input" type="week" [(ngModel)]="week" (change)="load()" style="width:200px" />
        </ng-container>

        <!-- Mensual -->
        <ng-container *ngIf="reportType() === 'monthly'">
          <input class="input" type="month" [(ngModel)]="month" (change)="load()" style="width:160px" />
        </ng-container>

        <!-- Inventario -->
        <ng-container *ngIf="reportType() === 'inventory'">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
            <input type="checkbox" [(ngModel)]="includeZeroStock" (change)="load()" />
            Incluir productos sin stock
          </label>
        </ng-container>

        <!-- Rotación -->
        <ng-container *ngIf="reportType() === 'rotation'">
          <label style="font-size:12px;color:var(--fg-muted)">Desde</label>
          <input class="input" type="date" [(ngModel)]="rotFrom" style="width:160px" />
          <label style="font-size:12px;color:var(--fg-muted)">Hasta</label>
          <input class="input" type="date" [(ngModel)]="rotTo" style="width:160px" />
          <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
            <input type="checkbox" [(ngModel)]="includeNoMovement" />
            Sin movimiento
          </label>
          <button class="btn primary" (click)="load()">
            <sigi-icon name="search" /> Generar
          </button>
        </ng-container>

        <!-- Actividad de producto -->
        <ng-container *ngIf="reportType() === 'activity'">
          <div class="input-group" style="flex:1;min-width:260px">
            <sigi-icon name="package" />
            <input class="input" [(ngModel)]="actProductId"
                   placeholder="ID del producto (UUID)…"
                   (keyup.enter)="loadActivity()" />
          </div>
          <label style="font-size:12px;color:var(--fg-muted)">Desde</label>
          <input class="input" type="date" [(ngModel)]="actFrom" style="width:160px" />
          <label style="font-size:12px;color:var(--fg-muted)">Hasta</label>
          <input class="input" type="date" [(ngModel)]="actTo" style="width:160px" />
          <button class="btn primary" [disabled]="!actProductId.trim()" (click)="loadActivity()">
            <sigi-icon name="search" /> Buscar
          </button>
        </ng-container>

        <!-- Operadores -->
        <ng-container *ngIf="reportType() === 'operators'">
          <label style="font-size:12px;color:var(--fg-muted)">Desde</label>
          <input class="input" type="date" [(ngModel)]="opFrom" style="width:160px" />
          <label style="font-size:12px;color:var(--fg-muted)">Hasta</label>
          <input class="input" type="date" [(ngModel)]="opTo" style="width:160px" />
          <button class="btn primary" (click)="load()">
            <sigi-icon name="search" /> Generar
          </button>
        </ng-container>
      </div>

      <!-- ── Cargando ────────────────────────────────────────────────── -->
      <div *ngIf="loading()"
           style="padding:80px;text-align:center;color:var(--fg-muted);font-size:14px">
        Cargando reporte…
      </div>

      <!-- ══════════════════════════════════════════════════════════════ -->
      <!-- Contenido                                                      -->
      <!-- ══════════════════════════════════════════════════════════════ -->
      <ng-container *ngIf="!loading()" [ngSwitch]="reportType()">

        <!-- ════════════ DIARIO ════════════ -->
        <ng-container *ngSwitchCase="'daily'">

          <div class="grid-3" style="margin-bottom:20px">
            <sigi-kpi label="Unidades vendidas"  icon="cart"
                      [value]="dailyData()?.totalUnitsSold ?? '—'"
                      deltaLabel="salidas por ventas" />
            <sigi-kpi label="Unidades ingresadas" icon="upload"
                      [value]="dailyData()?.totalUnitsEntered ?? '—'"
                      deltaLabel="entradas a bodega" />
            <sigi-kpi label="Movimientos" icon="receipt"
                      [value]="dailyData()?.movements?.length ?? '—'"
                      deltaLabel="registros del día" />
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <h3 class="card-title">Movimientos del día</h3>
                <p class="card-sub">{{ dailyData()?.movements?.length ?? 0 }} registros</p>
              </div>
              <div class="seg">
                <button [class.active]="mvFilter() === 'all'"          (click)="mvFilter.set('all')">Todos</button>
                <button [class.active]="mvFilter() === 'Venta'"        (click)="mvFilter.set('Venta')">Ventas</button>
                <button [class.active]="mvFilter() === 'EntradaStock'" (click)="mvFilter.set('EntradaStock')">Entradas</button>
              </div>
            </div>
            <div class="card-body flush">
              <div *ngIf="filteredMovements().length; else emptyDaily" class="tbl-wrap">
                <table class="tbl">
                  <thead><tr>
                    <th>Tipo</th><th>Hora</th><th>Producto</th>
                    <th class="num">Cantidad</th><th class="num">Stock resultante</th>
                  </tr></thead>
                  <tbody>
                    <tr *ngFor="let m of filteredMovements()">
                      <td>
                        <sigi-badge [variant]="m.type === 'Venta' ? 'info' : 'success'" [dot]="true">
                          {{ m.type === 'Venta' ? 'Venta' : 'Entrada' }}
                        </sigi-badge>
                      </td>
                      <td>{{ m.date | date:'HH:mm' }}</td>
                      <td style="font-weight:500">{{ m.productName }}</td>
                      <td class="num">{{ m.quantity }}</td>
                      <td class="num" style="color:var(--fg-muted)">{{ m.resultingStock }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <ng-template #emptyDaily>
                <sigi-empty icon="receipt" title="Sin movimientos"
                            sub="No hay registros para este día." />
              </ng-template>
            </div>
          </div>

        </ng-container>

        <!-- ════════════ SEMANAL ════════════ -->
        <ng-container *ngSwitchCase="'weekly'">

          <div class="grid-4" style="margin-bottom:20px">
            <sigi-kpi label="Unidades vendidas"
                      [value]="weeklyData()?.totals?.totalUnitsSold ?? '—'"
                      [deltaLabel]="weeklyData() ? 'semana ' + weeklyData()!.week : ''" />
            <sigi-kpi label="Total facturado"
                      [value]="weeklyData()?.totals?.totalSalesAmount != null
                                ? settings.formatCurrency(weeklyData()!.totals.totalSalesAmount!)
                                : '—'" />
            <sigi-kpi label="Unidades ingresadas"
                      [value]="weeklyData()?.totals?.totalUnitsEntered ?? '—'"
                      deltaLabel="entradas a bodega" />
            <sigi-kpi label="Día más fuerte"
                      [value]="peakDay()"
                      [deltaLabel]="peakUnits() ? peakUnits() + ' unidades' : ''" />
          </div>

          <div class="card" style="margin-bottom:20px">
            <div class="card-head">
              <div>
                <h3 class="card-title">Unidades vendidas por día</h3>
                <p class="card-sub">Tendencia semanal</p>
              </div>
            </div>
            <div class="card-body">
              <sigi-line-chart *ngIf="dailyChart().length; else emptyWeekChart"
                               [data]="dailyChart()" color="var(--c2)" [moneyFormat]="false" />
              <ng-template #emptyWeekChart>
                <sigi-empty icon="trending" title="Sin datos para esta semana"
                            sub="No hay movimientos registrados." />
              </ng-template>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><h3 class="card-title">Top productos de la semana</h3></div>
            <div class="card-body flush">
              <table *ngIf="topWeekly().length; else emptyWeekTop" class="tbl">
                <thead><tr>
                  <th>#</th><th>Producto</th><th class="num">Unidades vendidas</th>
                </tr></thead>
                <tbody>
                  <tr *ngFor="let p of topWeekly(); let i = index">
                    <td style="color:var(--fg-muted);font-weight:600;width:30px">{{ i + 1 }}</td>
                    <td style="font-weight:500">{{ p.productName }}</td>
                    <td class="num">{{ p.totalUnits }}</td>
                  </tr>
                </tbody>
              </table>
              <ng-template #emptyWeekTop>
                <sigi-empty icon="package" title="Sin ventas esta semana" sub="No hay productos vendidos." />
              </ng-template>
            </div>
          </div>

        </ng-container>

        <!-- ════════════ MENSUAL ════════════ -->
        <ng-container *ngSwitchCase="'monthly'">

          <div class="grid-4" style="margin-bottom:20px">
            <sigi-kpi label="Unidades vendidas"
                      [value]="monthlyData()?.totals?.totalUnitsSold ?? '—'"
                      [deltaLabel]="cmp() ? deltaLabel(cmp()!.salesVariationPct) : ''" />
            <sigi-kpi label="Total facturado"
                      [value]="monthlyData()?.totals?.totalSalesAmount != null
                                ? settings.formatCurrency(monthlyData()!.totals.totalSalesAmount!)
                                : '—'"
                      [deltaLabel]="cmp()?.salesAmountVariationPct != null
                                ? deltaLabel(cmp()!.salesAmountVariationPct!) + ' (monto)'
                                : ''" />
            <sigi-kpi label="Unidades ingresadas"
                      [value]="monthlyData()?.totals?.totalUnitsEntered ?? '—'"
                      [deltaLabel]="cmp() ? deltaLabel(cmp()!.entriesVariationPct) : ''" />
            <sigi-kpi label="Semanas operativas"
                      [value]="monthlyData()?.weeklySummary?.length ?? '—'"
                      deltaLabel="con actividad registrada" />
          </div>

          <div class="card" style="margin-bottom:20px">
            <div class="card-head">
              <h3 class="card-title">Unidades vendidas por semana</h3>
              <p class="card-sub">Distribución mensual</p>
            </div>
            <div class="card-body">
              <sigi-bar-chart *ngIf="weeksChart().length; else emptyMonthChart"
                              [data]="weeksChart()" color="var(--c2)" [moneyFormat]="false" />
              <ng-template #emptyMonthChart>
                <sigi-empty icon="trending" title="Sin datos para este mes"
                            sub="No hay movimientos registrados." />
              </ng-template>
            </div>
          </div>

          <div class="grid-21">
            <div class="card">
              <div class="card-head"><h3 class="card-title">Mayor rotación del mes</h3></div>
              <div class="card-body flush">
                <table *ngIf="topHigh().length; else emptyMonthTop" class="tbl">
                  <thead><tr>
                    <th>#</th><th>Producto</th><th class="num">Unidades</th>
                  </tr></thead>
                  <tbody>
                    <tr *ngFor="let p of topHigh(); let i = index">
                      <td style="color:var(--fg-muted);font-weight:600;width:30px">{{ i + 1 }}</td>
                      <td style="font-weight:500">{{ p.productName }}</td>
                      <td class="num">{{ p.totalUnits }}</td>
                    </tr>
                  </tbody>
                </table>
                <ng-template #emptyMonthTop>
                  <sigi-empty icon="trending" title="Sin datos" sub="No hay ventas este mes." />
                </ng-template>
              </div>
            </div>

            <div class="card">
              <div class="card-head"><h3 class="card-title">Comparativo mensual</h3></div>
              <div class="card-body">
                <ng-container *ngIf="cmp(); else noCmp">
                  <div style="display:flex;flex-direction:column;gap:14px">
                    <div style="display:flex;justify-content:space-between;align-items:center;
                                padding-bottom:10px;border-bottom:1px solid var(--border-soft)">
                      <div>
                        <div style="font-size:11px;color:var(--fg-muted);text-transform:uppercase;letter-spacing:.04em">Ventas (unidades)</div>
                        <div style="font-size:18px;font-weight:600">{{ cmp()!.currentMonthUnitsSold }}</div>
                        <div style="font-size:11px;color:var(--fg-muted)">{{ cmp()!.previousMonth }}: {{ cmp()!.previousMonthUnitsSold }}</div>
                      </div>
                      <sigi-badge [variant]="cmp()!.salesVariationPct >= 0 ? 'success' : 'danger'" [dot]="true">
                        {{ cmp()!.salesVariationPct >= 0 ? '+' : '' }}{{ cmp()!.salesVariationPct.toFixed(1) }}%
                      </sigi-badge>
                    </div>
                    <div *ngIf="cmp()!.currentMonthSalesAmount != null"
                         style="display:flex;justify-content:space-between;align-items:center;
                                padding-bottom:10px;border-bottom:1px solid var(--border-soft)">
                      <div>
                        <div style="font-size:11px;color:var(--fg-muted);text-transform:uppercase;letter-spacing:.04em">Facturado (monto)</div>
                        <div style="font-size:18px;font-weight:600">{{ cmp()!.currentMonthSalesAmount | sigiCurrency }}</div>
                        <div style="font-size:11px;color:var(--fg-muted)">{{ cmp()!.previousMonth }}: {{ cmp()!.previousMonthSalesAmount | sigiCurrency }}</div>
                      </div>
                      <sigi-badge *ngIf="cmp()!.salesAmountVariationPct != null"
                                  [variant]="cmp()!.salesAmountVariationPct! >= 0 ? 'success' : 'danger'" [dot]="true">
                        {{ cmp()!.salesAmountVariationPct! >= 0 ? '+' : '' }}{{ cmp()!.salesAmountVariationPct!.toFixed(1) }}%
                      </sigi-badge>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <div>
                        <div style="font-size:11px;color:var(--fg-muted);text-transform:uppercase;letter-spacing:.04em">Entradas (unidades)</div>
                        <div style="font-size:18px;font-weight:600">{{ cmp()!.currentMonthUnitsEntered }}</div>
                        <div style="font-size:11px;color:var(--fg-muted)">{{ cmp()!.previousMonth }}: {{ cmp()!.previousMonthUnitsEntered }}</div>
                      </div>
                      <sigi-badge [variant]="cmp()!.entriesVariationPct >= 0 ? 'success' : 'danger'" [dot]="true">
                        {{ cmp()!.entriesVariationPct >= 0 ? '+' : '' }}{{ cmp()!.entriesVariationPct.toFixed(1) }}%
                      </sigi-badge>
                    </div>
                  </div>
                </ng-container>
                <ng-template #noCmp>
                  <sigi-empty icon="receipt" title="Sin comparativo"
                              sub="No hay datos del mes anterior." />
                </ng-template>
              </div>
            </div>
          </div>

        </ng-container>

        <!-- ════════════ VALOR INVENTARIO ════════════ -->
        <ng-container *ngSwitchCase="'inventory'">

          <div class="grid-3" style="margin-bottom:20px">
            <sigi-kpi label="Valor total" icon="box"
                      [value]="inventoryData() ? settings.formatCurrency(inventoryData()!.totalValue) : '—'"
                      deltaLabel="en inventario" />
            <sigi-kpi label="Productos" icon="package"
                      [value]="inventoryData()?.totalProducts ?? '—'"
                      deltaLabel="SKUs activos" />
            <sigi-kpi label="Unidades totales" icon="upload"
                      [value]="inventoryData()?.totalUnits ?? '—'"
                      deltaLabel="en bodega" />
          </div>

          <div class="card" style="margin-bottom:20px">
            <div class="card-head">
              <div>
                <h3 class="card-title">Valor por categoría</h3>
                <p class="card-sub">{{ inventoryData()?.byCategory?.length ?? 0 }} categorías</p>
              </div>
            </div>
            <div class="card-body flush">
              <div *ngIf="inventoryData()?.byCategory?.length; else emptyCat" class="tbl-wrap">
                <table class="tbl">
                  <thead><tr>
                    <th>Categoría</th>
                    <th class="num">Productos</th>
                    <th class="num">Unidades</th>
                    <th class="num">Valor</th>
                    <th style="min-width:140px">Participación</th>
                  </tr></thead>
                  <tbody>
                    <tr *ngFor="let c of inventoryData()!.byCategory">
                      <td style="font-weight:500">{{ c.categoryName }}</td>
                      <td class="num">{{ c.products }}</td>
                      <td class="num">{{ c.units }}</td>
                      <td class="num" style="font-weight:600">{{ c.value | sigiCurrency }}</td>
                      <td>
                        <div style="display:flex;align-items:center;gap:8px">
                          <div style="flex:1;height:6px;background:var(--bg-soft);border-radius:3px">
                            <div style="height:100%;background:var(--c1);border-radius:3px"
                                 [style.width]="c.sharePct + '%'"></div>
                          </div>
                          <span style="font-size:11px;color:var(--fg-muted);min-width:38px;text-align:right">
                            {{ c.sharePct.toFixed(1) }}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <ng-template #emptyCat>
                <sigi-empty icon="box" title="Sin datos de categorías"
                            sub="No hay información de inventario disponible." />
              </ng-template>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <h3 class="card-title">Productos en riesgo</h3>
                <p class="card-sub">Stock por debajo del mínimo</p>
              </div>
            </div>
            <div class="card-body flush">
              <div *ngIf="inventoryData()?.atRisk?.length; else emptyRisk" class="tbl-wrap">
                <table class="tbl">
                  <thead><tr>
                    <th>Producto</th><th>Categoría</th>
                    <th class="num">Stock</th><th class="num">Mínimo</th>
                    <th class="num">P. unitario</th><th class="num">Valor en riesgo</th>
                  </tr></thead>
                  <tbody>
                    <tr *ngFor="let r of inventoryData()!.atRisk">
                      <td style="font-weight:500">{{ r.productName }}</td>
                      <td style="color:var(--fg-muted)">{{ r.categoryName }}</td>
                      <td class="num stock-low">{{ r.quantity }}</td>
                      <td class="num" style="color:var(--fg-muted)">{{ r.minimumStock }}</td>
                      <td class="num">{{ r.unitPrice | sigiCurrency }}</td>
                      <td class="num" style="font-weight:600;color:var(--danger)">{{ r.value | sigiCurrency }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <ng-template #emptyRisk>
                <sigi-empty icon="check" title="Sin productos en riesgo"
                            sub="Todos los productos tienen stock suficiente." />
              </ng-template>
            </div>
          </div>

        </ng-container>

        <!-- ════════════ ROTACIÓN DE STOCK ════════════ -->
        <ng-container *ngSwitchCase="'rotation'">

          <div *ngIf="!rotationData()" style="padding:60px;text-align:center;color:var(--fg-muted)">
            <sigi-empty icon="refresh" title="Selecciona un período"
                        sub="Elige el rango de fechas y haz clic en Generar." />
          </div>

          <ng-container *ngIf="rotationData() as rot">

            <div class="grid-4" style="margin-bottom:20px">
              <sigi-kpi label="Productos analizados" [value]="rot.totalItems" />
              <sigi-kpi label="Alta rotación"
                        [value]="countByClass(rot, 'Alta')"
                        deltaLabel="productos activos" />
              <sigi-kpi label="Baja rotación"
                        [value]="countByClass(rot, 'Baja')"
                        deltaLabel="requieren atención" />
              <sigi-kpi label="Sin movimiento"
                        [value]="countByClass(rot, 'Sin movimiento')"
                        deltaLabel="sin ventas en el período" />
            </div>

            <div class="card">
              <div class="card-head">
                <div>
                  <h3 class="card-title">Rotación por producto</h3>
                  <p class="card-sub">{{ filteredRotation().length }} de {{ rot.items.length }} productos</p>
                </div>
                <div class="seg">
                  <button [class.active]="rotClassFilter() === 'all'"           (click)="rotClassFilter.set('all')">Todos</button>
                  <button [class.active]="rotClassFilter() === 'Alta'"          (click)="rotClassFilter.set('Alta')">Alta</button>
                  <button [class.active]="rotClassFilter() === 'Media'"         (click)="rotClassFilter.set('Media')">Media</button>
                  <button [class.active]="rotClassFilter() === 'Baja'"          (click)="rotClassFilter.set('Baja')">Baja</button>
                  <button [class.active]="rotClassFilter() === 'Sin movimiento'" (click)="rotClassFilter.set('Sin movimiento')">Sin mov.</button>
                </div>
              </div>
              <div class="card-body flush">
                <div *ngIf="filteredRotation().length; else emptyRot" class="tbl-wrap">
                  <table class="tbl">
                    <thead><tr>
                      <th>Producto</th><th>Categoría</th>
                      <th class="num">Entradas</th><th class="num">Salidas</th>
                      <th class="num">Stock actual</th>
                      <th class="num">Índice</th>
                      <th>Clasificación</th>
                      <th>Última venta</th>
                    </tr></thead>
                    <tbody>
                      <tr *ngFor="let r of filteredRotation()">
                        <td>
                          <div style="font-weight:500">{{ r.productName }}</div>
                          <div *ngIf="!r.available"
                               style="font-size:10px;color:var(--danger)">Inactivo</div>
                        </td>
                        <td style="color:var(--fg-muted)">{{ r.categoryName }}</td>
                        <td class="num">{{ r.unitsIn }}</td>
                        <td class="num">{{ r.unitsOut }}</td>
                        <td class="num" [class.stock-low]="r.currentStock === 0">{{ r.currentStock }}</td>
                        <td class="num">
                          <div style="display:flex;align-items:center;gap:6px">
                            <div style="width:48px;height:5px;background:var(--bg-soft);border-radius:3px">
                              <div style="height:100%;border-radius:3px;background:var(--c1)"
                                   [style.width]="(r.rotationRatio * 100) + '%'"></div>
                            </div>
                            <span style="font-size:12px">{{ (r.rotationRatio * 100).toFixed(0) }}%</span>
                          </div>
                        </td>
                        <td>
                          <sigi-badge [variant]="rotVariant(r.classification)" [dot]="true">
                            {{ r.classification }}
                          </sigi-badge>
                        </td>
                        <td style="font-size:12px;color:var(--fg-muted)">
                          {{ r.lastSaleDate ? (r.lastSaleDate | date:'dd/MM/yy') : '—' }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <ng-template #emptyRot>
                  <sigi-empty icon="refresh" title="Sin resultados"
                              sub="No hay productos en esta clasificación." />
                </ng-template>
              </div>
            </div>

          </ng-container>
        </ng-container>

        <!-- ════════════ ACTIVIDAD DE PRODUCTO ════════════ -->
        <ng-container *ngSwitchCase="'activity'">

          <div *ngIf="!activityData()" style="padding:60px">
            <sigi-empty icon="receipt" title="Ingresa un producto"
                        sub="Escribe el ID del producto en el campo de búsqueda y presiona Buscar." />
          </div>

          <ng-container *ngIf="activityData() as act">

            <div class="card">
              <div class="card-head">
                <div>
                  <h3 class="card-title">Historial de eventos</h3>
                  <p class="card-sub">{{ act.totalCount }} eventos registrados</p>
                </div>
              </div>
              <div class="card-body flush">
                <div *ngIf="act.events.length; else emptyAct"
                     style="display:flex;flex-direction:column">
                  <div *ngFor="let ev of act.events; let last = last"
                       style="display:flex;align-items:flex-start;gap:14px;padding:14px 18px;
                              border-bottom:1px solid var(--border-soft)">
                    <!-- Ícono de acción -->
                    <div style="width:34px;height:34px;border-radius:8px;flex-shrink:0;
                                display:grid;place-items:center"
                         [style.background]="actBg(ev.action)"
                         [style.color]="actColor(ev.action)">
                      <sigi-icon [name]="actIcon(ev.action)" [size]="15" />
                    </div>

                    <!-- Detalle -->
                    <div style="flex:1;min-width:0">
                      <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px">
                        <sigi-badge [variant]="actVariant(ev.action)">{{ actLabel(ev.action) }}</sigi-badge>
                        <span *ngIf="ev.userName"
                              style="font-size:11px;color:var(--fg-muted)">
                          por {{ ev.userName }}
                        </span>
                      </div>
                      <div style="font-size:12px;color:var(--fg-muted);word-break:break-word">
                        {{ ev.detail }}
                      </div>
                    </div>

                    <!-- Fecha -->
                    <div style="font-size:11px;color:var(--fg-muted);text-align:right;flex-shrink:0">
                      {{ ev.date | date:'dd/MM/yy' }}<br>
                      <span style="font-weight:500">{{ ev.date | date:'HH:mm' }}</span>
                    </div>
                  </div>
                </div>
                <ng-template #emptyAct>
                  <sigi-empty icon="receipt" title="Sin eventos"
                              sub="No hay actividad registrada para este producto en el período." />
                </ng-template>
              </div>
            </div>

            <!-- Paginación -->
            <div *ngIf="actTotalPages() > 1"
                 style="display:flex;align-items:center;justify-content:space-between;
                        padding:10px 0;font-size:12px;color:var(--fg-muted)">
              <span>Página {{ actPage() }} de {{ actTotalPages() }}</span>
              <div style="display:flex;gap:4px">
                <button class="btn ghost sm" [disabled]="actPage() <= 1" (click)="actPrev()">
                  <sigi-icon name="chevL" /> Anterior
                </button>
                <button class="btn ghost sm" [disabled]="actPage() >= actTotalPages()" (click)="actNext()">
                  Siguiente <sigi-icon name="chevR" />
                </button>
              </div>
            </div>

          </ng-container>
        </ng-container>

        <!-- ════════════ OPERADORES ════════════ -->
        <ng-container *ngSwitchCase="'operators'">

          <div *ngIf="!operatorsData()" style="padding:60px">
            <sigi-empty icon="users" title="Selecciona un período"
                        sub="Elige el rango de fechas y haz clic en Generar." />
          </div>

          <ng-container *ngIf="operatorsData() as ops">

            <div class="grid-3" style="margin-bottom:20px">
              <sigi-kpi label="Operadores activos" icon="users"
                        [value]="ops.operators.length"
                        deltaLabel="en el período" />
              <sigi-kpi label="Total facturado" icon="cart"
                        [value]="settings.formatCurrency(totalOpSales(ops))"
                        deltaLabel="en ventas" />
              <sigi-kpi label="Total entradas" icon="upload"
                        [value]="settings.formatCurrency(totalOpEntries(ops))"
                        deltaLabel="valor ingresado" />
            </div>

            <div class="card">
              <div class="card-head">
                <h3 class="card-title">Rendimiento por operador</h3>
                <p class="card-sub">
                  {{ ops.operators.length }} operadores ·
                  del {{ ops.from | date:'dd/MM/yy' }} al {{ ops.to | date:'dd/MM/yy' }}
                </p>
              </div>
              <div class="card-body flush">
                <div *ngIf="ops.operators.length; else emptyOps" class="tbl-wrap">
                  <table class="tbl">
                    <thead>
                      <tr>
                        <th>Operador</th>
                        <th class="num">Ventas</th>
                        <th class="num">Facturado</th>
                        <th class="num">Prod. únicos</th>
                        <th class="num">Entradas</th>
                        <th class="num">Uds. ingresadas</th>
                        <th class="num">Valor entradas</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr *ngFor="let op of ops.operators">
                        <td>
                          <div style="font-weight:500">{{ op.fullName }}</div>
                          <div class="mono" style="font-size:11px;color:var(--fg-muted)">
                            &#64;{{ op.userName }}
                          </div>
                        </td>
                        <td class="num">{{ op.salesCount }}</td>
                        <td class="num" style="font-weight:600">{{ op.totalSalesAmount | sigiCurrency }}</td>
                        <td class="num">{{ op.uniqueProducts }}</td>
                        <td class="num">{{ op.stockEntriesCount }}</td>
                        <td class="num">{{ op.totalUnitsEntered }}</td>
                        <td class="num">{{ op.totalEntriesValue | sigiCurrency }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <ng-template #emptyOps>
                  <sigi-empty icon="users" title="Sin actividad"
                              sub="No hay operadores con movimientos en este período." />
                </ng-template>
              </div>
            </div>

          </ng-container>
        </ng-container>

      </ng-container>
    </div>
  `,
})
export class AdminReportsComponent implements OnInit {
  readonly tabs = TABS;

  reportType = signal<ReportType>('daily');
  loading    = signal(false);
  exporting  = signal(false);

  // ── Filtros por tipo ──────────────────────────────────────────────
  // Diario
  date = this.today();
  // Semanal
  week = this.currentWeekStr();
  // Mensual
  month = new Date().toISOString().slice(0, 7);
  // Inventario
  includeZeroStock = false;
  // Rotación
  rotFrom = this.firstOfMonth();
  rotTo   = this.today();
  includeNoMovement = true;
  // Actividad
  actProductId = '';
  actFrom = this.firstOfMonth();
  actTo   = this.today();
  actPage = signal(1);
  // Operadores
  opFrom = this.firstOfMonth();
  opTo   = this.today();

  // ── Datos ─────────────────────────────────────────────────────────
  dailyData     = signal<DailyReportResponse | null>(null);
  weeklyData    = signal<WeeklyReportResponse | null>(null);
  monthlyData   = signal<MonthlyReportResponse | null>(null);
  inventoryData = signal<InventoryValueResponse | null>(null);
  rotationData  = signal<StockRotationResponse | null>(null);
  activityData  = signal<ProductActivityResponse | null>(null);
  operatorsData = signal<OperatorActivityResponse | null>(null);

  // ── Computed — Diario ─────────────────────────────────────────────
  mvFilter = signal<'all' | 'Venta' | 'EntradaStock'>('all');

  filteredMovements = computed<MovementDetail[]>(() => {
    const mv = this.dailyData()?.movements ?? [];
    const f  = this.mvFilter();
    return f === 'all' ? mv : mv.filter(m => m.type === f);
  });

  // ── Computed — Semanal ────────────────────────────────────────────
  dailyChart = computed<ChartData[]>(() =>
    (this.weeklyData()?.dailyMovements ?? []).map(d => ({
      label: new Date(d.day).toLocaleDateString('es-CO', { weekday: 'short' }),
      value: d.unitsSold,
    }))
  );

  peakDay = computed<string>(() => {
    const days = this.weeklyData()?.dailyMovements ?? [];
    if (!days.length) return '—';
    const peak = days.reduce((a, b) => a.unitsSold >= b.unitsSold ? a : b);
    return new Date(peak.day).toLocaleDateString('es-CO', { weekday: 'long' });
  });

  peakUnits = computed<number>(() => {
    const days = this.weeklyData()?.dailyMovements ?? [];
    return days.length ? Math.max(...days.map(d => d.unitsSold)) : 0;
  });

  topWeekly = computed(() => this.weeklyData()?.topProducts ?? []);

  // ── Computed — Mensual ────────────────────────────────────────────
  weeksChart = computed<ChartData[]>(() =>
    (this.monthlyData()?.weeklySummary ?? []).map(w => ({
      label: 'Sem ' + w.weekNumber,
      value: w.unitsSold,
    }))
  );

  topHigh = computed(() => this.monthlyData()?.topHighRotation ?? []);
  cmp     = computed(() => this.monthlyData()?.previousMonthComparison ?? null);

  // ── Computed — Rotación ───────────────────────────────────────────
  rotClassFilter = signal<'all' | RotationClassification>('all');

  filteredRotation = computed<StockRotationItem[]>(() => {
    const items = this.rotationData()?.items ?? [];
    const cf    = this.rotClassFilter();
    return cf === 'all' ? items : items.filter(i => i.classification === cf);
  });

  // ── Computed — Actividad ──────────────────────────────────────────
  actTotalPages = computed(() => {
    const d = this.activityData();
    if (!d || d.pageSize === 0) return 1;
    return Math.ceil(d.totalCount / d.pageSize);
  });

  // ── Period label ──────────────────────────────────────────────────
  get periodLabel(): string {
    const t = this.reportType();
    if (t === 'daily')
      return new Date(this.date + 'T12:00:00').toLocaleDateString('es-CO', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      });
    if (t === 'weekly') {
      const r = this.weeklyData();
      if (!r) return this.week;
      const from = new Date(r.from).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
      const to   = new Date(r.to).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
      return `${from} – ${to}`;
    }
    if (t === 'monthly')
      return new Date(this.month + '-01').toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
    if (t === 'inventory') return 'Valor actual del inventario';
    if (t === 'rotation')  return `Rotación: ${this.rotFrom} → ${this.rotTo}`;
    if (t === 'activity')  return this.actProductId ? `Historial del producto ${this.actProductId.slice(0, 8)}…` : 'Historial de producto';
    if (t === 'operators') return `Operadores: ${this.opFrom} → ${this.opTo}`;
    return '';
  }

  canExportPdf(): boolean {
    return ['daily', 'weekly', 'monthly', 'inventory'].includes(this.reportType());
  }

  constructor(
    private reportService: ReportService,
    public settings: SettingsService,
    private toast: ToastService,
  ) {}

  ngOnInit() { this.load(); }

  setType(t: ReportType) {
    this.reportType.set(t);
    this.mvFilter.set('all');
    this.rotClassFilter.set('all');
    // Auto-load for types that don't need extra params
    if (['daily', 'weekly', 'monthly', 'inventory'].includes(t)) {
      this.load();
    }
    // Rotation, activity, operators wait for the user to press "Generar"
  }

  load() {
    const t = this.reportType();
    this.loading.set(true);

    if (t === 'daily') {
      this.reportService.daily(this.date).subscribe({
        next:  r => { this.dailyData.set(r);   this.loading.set(false); },
        error: () => { this.dailyData.set(null); this.loading.set(false); },
      });
    } else if (t === 'weekly') {
      this.reportService.weekly(this.week).subscribe({
        next:  r => { this.weeklyData.set(r);   this.loading.set(false); },
        error: () => { this.weeklyData.set(null); this.loading.set(false); },
      });
    } else if (t === 'monthly') {
      this.reportService.monthly(this.month).subscribe({
        next:  r => { this.monthlyData.set(r);   this.loading.set(false); },
        error: () => { this.monthlyData.set(null); this.loading.set(false); },
      });
    } else if (t === 'inventory') {
      this.reportService.inventoryValue(this.includeZeroStock).subscribe({
        next:  r => { this.inventoryData.set(r);   this.loading.set(false); },
        error: () => { this.inventoryData.set(null); this.loading.set(false); },
      });
    } else if (t === 'rotation') {
      this.reportService.stockRotation(this.rotFrom, this.rotTo, this.includeNoMovement).subscribe({
        next:  r => { this.rotationData.set(r);   this.loading.set(false); },
        error: () => { this.rotationData.set(null); this.loading.set(false); },
      });
    } else if (t === 'operators') {
      this.reportService.operatorActivity({ from: this.opFrom, to: this.opTo }).subscribe({
        next:  r => { this.operatorsData.set(r);   this.loading.set(false); },
        error: () => { this.operatorsData.set(null); this.loading.set(false); },
      });
    } else {
      this.loading.set(false);
    }
  }

  loadActivity() {
    if (!this.actProductId.trim()) return;
    this.actPage.set(1);
    this.fetchActivity();
  }

  private fetchActivity() {
    this.loading.set(true);
    this.reportService.productActivity({
      productId: this.actProductId.trim(),
      from:      this.actFrom,
      to:        this.actTo,
      page:      this.actPage(),
      pageSize:  50,
    }).subscribe({
      next:  r => { this.activityData.set(r);   this.loading.set(false); },
      error: () => { this.activityData.set(null); this.loading.set(false); },
    });
  }

  actPrev() { this.actPage.update(p => p - 1); this.fetchActivity(); }
  actNext() { this.actPage.update(p => p + 1); this.fetchActivity(); }

  // ── PDF export ────────────────────────────────────────────────────
  exportPdf() {
    const t = this.reportType();
    this.exporting.set(true);

    let req$;
    let filename = 'reporte';
    if (t === 'daily')     { req$ = this.reportService.exportDailyPdf(this.date);     filename = `reporte-diario-${this.date}`; }
    else if (t === 'weekly')  { req$ = this.reportService.exportWeeklyPdf(this.week);   filename = `reporte-semanal-${this.week}`; }
    else if (t === 'monthly') { req$ = this.reportService.exportMonthlyPdf(this.month); filename = `reporte-mensual-${this.month}`; }
    else                      { req$ = this.reportService.exportInventoryValuePdf();    filename = `inventario-${this.today()}`; }

    req$.subscribe({
      next: blob => {
        this.triggerDownload(blob, filename);
        this.exporting.set(false);
      },
      error: () => {
        this.toast.show('No se pudo generar el PDF. Intenta de nuevo.', 'error');
        this.exporting.set(false);
      },
    });
  }

  private triggerDownload(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a   = document.createElement('a');
    a.href     = url;
    a.download = `${name}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Helpers de rotación ───────────────────────────────────────────
  rotVariant(c: RotationClassification): BadgeVariant {
    if (c === 'Alta')   return 'success';
    if (c === 'Media')  return 'warning';
    if (c === 'Baja')   return 'danger';
    return 'default';
  }

  countByClass(rot: StockRotationResponse, cls: RotationClassification): number {
    return rot.items.filter(i => i.classification === cls).length;
  }

  // ── Helpers de actividad ──────────────────────────────────────────
  actIcon(a: ProductActivityAction): string {
    if (a === 'Create') return 'plus';
    if (a === 'Update') return 'edit';
    if (a === 'Delete') return 'trash';
    return 'shield'; // SetAvailability
  }

  actVariant(a: ProductActivityAction): BadgeVariant {
    if (a === 'Create') return 'success';
    if (a === 'Update') return 'info';
    if (a === 'Delete') return 'danger';
    return 'warning';
  }

  actLabel(a: ProductActivityAction): string {
    if (a === 'Create')          return 'Creación';
    if (a === 'Update')          return 'Actualización';
    if (a === 'Delete')          return 'Eliminación';
    if (a === 'SetAvailability') return 'Disponibilidad';
    return a;
  }

  actBg(a: ProductActivityAction): string {
    if (a === 'Create') return 'rgba(34,197,94,.12)';
    if (a === 'Update') return 'rgba(59,130,246,.12)';
    if (a === 'Delete') return 'rgba(239,68,68,.12)';
    return 'rgba(245,158,11,.12)';
  }

  actColor(a: ProductActivityAction): string {
    if (a === 'Create') return 'var(--success)';
    if (a === 'Update') return 'var(--c2)';
    if (a === 'Delete') return 'var(--danger)';
    return '#f59e0b';
  }

  // ── Helpers de operadores ─────────────────────────────────────────
  totalOpSales(ops: OperatorActivityResponse): number {
    return ops.operators.reduce((s, o) => s + o.totalSalesAmount, 0);
  }

  totalOpEntries(ops: OperatorActivityResponse): number {
    return ops.operators.reduce((s, o) => s + o.totalEntriesValue, 0);
  }

  // ── Helpers de fecha ──────────────────────────────────────────────
  deltaLabel(pct: number): string {
    return (pct >= 0 ? '+' : '') + pct.toFixed(1) + '% vs. período anterior';
  }

  private today(): string {
    return new Date().toISOString().split('T')[0];
  }

  private firstOfMonth(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  }

  private currentWeekStr(): string {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
  }
}
