import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../../../core/services/report.service';
import { MonthlyReportResponse } from '../../../../core/models/report.model';
import { KpiCardComponent } from '../../../../shared/components/kpi-card/kpi-card.component';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { BarChartComponent, ChartData } from '../../../../shared/components/charts/bar-chart.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'sigi-report-monthly',
  standalone: true,
  imports: [CommonModule, FormsModule, KpiCardComponent, BadgeComponent, BarChartComponent, EmptyStateComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div><h1 class="page-title">Reporte mensual</h1><p class="page-sub">{{ monthLabel }}</p></div>
        <div class="page-actions">
          <input class="input" type="month" [(ngModel)]="month" (change)="load()" style="width:160px" />
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:20px">
        <sigi-kpi label="Unidades vendidas"
                  [value]="report()?.totals?.totalUnitsSold ?? '—'"
                  [deltaLabel]="cmp() ? deltaLabel(cmp()!.salesVariationPct) : ''" />
        <sigi-kpi label="Unidades ingresadas"
                  [value]="report()?.totals?.totalUnitsEntered ?? '—'"
                  [deltaLabel]="cmp() ? deltaLabel(cmp()!.entriesVariationPct) : ''" />
        <sigi-kpi label="Movimientos totales"
                  [value]="report()?.totals?.totalMovements ?? '—'" />
        <sigi-kpi label="Semanas operativas"
                  [value]="report()?.weeklySummary?.length ?? '—'"
                  deltaLabel="con actividad registrada" />
      </div>

      <div class="card" style="margin-bottom:20px">
        <div class="card-head">
          <h3 class="card-title">Unidades vendidas por semana</h3>
          <p class="card-sub">Distribución mensual</p>
        </div>
        <div class="card-body">
          <sigi-bar-chart *ngIf="weeksChart().length; else emptyChart"
                          [data]="weeksChart()" color="var(--c2)" [moneyFormat]="false" />
          <ng-template #emptyChart>
            <sigi-empty icon="trending" title="Sin datos para este mes" sub="No hay movimientos registrados." />
          </ng-template>
        </div>
      </div>

      <div class="grid-21">
        <div class="card">
          <div class="card-head"><h3 class="card-title">Mayor rotación del mes</h3></div>
          <div class="card-body flush">
            <table *ngIf="topHigh().length; else emptyHigh" class="tbl">
              <thead><tr><th>#</th><th>Producto</th><th class="num">Unidades</th></tr></thead>
              <tbody>
                <tr *ngFor="let p of topHigh(); let i = index">
                  <td style="color:var(--fg-muted);font-weight:600;width:30px">{{ i + 1 }}</td>
                  <td style="font-weight:500">{{ p.productName }}</td>
                  <td class="num">{{ p.totalUnits }}</td>
                </tr>
              </tbody>
            </table>
            <ng-template #emptyHigh>
              <sigi-empty icon="trending" title="Sin datos" sub="No hay ventas registradas este mes." />
            </ng-template>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3 class="card-title">Comparativo mensual</h3></div>
          <div class="card-body">
            <ng-container *ngIf="cmp(); else noCmp">
              <div style="display:flex;flex-direction:column;gap:14px">
                <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--border-soft)">
                  <div>
                    <div style="font-size:11px;color:var(--fg-muted);text-transform:uppercase;letter-spacing:.04em">Ventas (unidades)</div>
                    <div style="font-size:18px;font-weight:600">{{ cmp()!.currentMonthUnitsSold }}</div>
                    <div style="font-size:11px;color:var(--fg-muted)">{{ cmp()!.previousMonth }}: {{ cmp()!.previousMonthUnitsSold }}</div>
                  </div>
                  <sigi-badge [variant]="cmp()!.salesVariationPct >= 0 ? 'success' : 'danger'" [dot]="true">
                    {{ cmp()!.salesVariationPct >= 0 ? '+' : '' }}{{ cmp()!.salesVariationPct.toFixed(1) }}%
                  </sigi-badge>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--border-soft)">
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
    </div>
  `,
})
export class ReportMonthlyComponent implements OnInit {
  report  = signal<MonthlyReportResponse | null>(null);
  loading = signal(false);
  month   = new Date().toISOString().slice(0, 7);

  weeksChart = computed<ChartData[]>(() =>
    (this.report()?.weeklySummary ?? []).map(w => ({
      label: 'Sem ' + w.weekNumber,
      value: w.unitsSold,
    }))
  );

  topHigh = computed(() => this.report()?.topHighRotation ?? []);
  cmp     = computed(() => this.report()?.previousMonthComparison ?? null);

  get monthLabel(): string {
    return new Date(this.month + '-01').toLocaleDateString('es-CO', {
      month: 'long', year: 'numeric',
    });
  }

  deltaLabel(pct: number): string {
    return (pct >= 0 ? '+' : '') + pct.toFixed(1) + '% vs. mes anterior';
  }

  constructor(private reportService: ReportService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.reportService.monthly(this.month).subscribe({
      next: r => { this.report.set(r); this.loading.set(false); },
      error: () => { this.report.set(null); this.loading.set(false); },
    });
  }
}
