import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../../../core/services/report.service';
import { WeeklyReportResponse } from '../../../../core/models/report.model';
import { KpiCardComponent } from '../../../../shared/components/kpi-card/kpi-card.component';
import { LineChartComponent } from '../../../../shared/components/charts/line-chart.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ChartData } from '../../../../shared/components/charts/bar-chart.component';

@Component({
  selector: 'sigi-report-weekly',
  standalone: true,
  imports: [CommonModule, FormsModule, KpiCardComponent, LineChartComponent, EmptyStateComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Reporte semanal</h1>
          <p class="page-sub">{{ weekLabel }}</p>
        </div>
        <div class="page-actions">
          <input class="input" type="week" [(ngModel)]="week" (change)="load()" style="width:200px" />
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:20px">
        <sigi-kpi label="Unidades vendidas"
                  [value]="report()?.totals?.totalUnitsSold ?? '—'"
                  [deltaLabel]="report() ? 'semana ' + report()!.week : ''" />
        <sigi-kpi label="Unidades ingresadas"
                  [value]="report()?.totals?.totalUnitsEntered ?? '—'"
                  deltaLabel="entradas a bodega" />
        <sigi-kpi label="Movimientos totales"
                  [value]="report()?.totals?.totalMovements ?? '—'" />
        <sigi-kpi label="Día más fuerte"
                  [value]="peakDay()"
                  [deltaLabel]="peakUnits() ? peakUnits() + ' unidades' : ''" />
      </div>

      <div class="card" style="margin-bottom:20px">
        <div class="card-head">
          <div><h3 class="card-title">Unidades vendidas por día</h3><p class="card-sub">Tendencia semanal</p></div>
        </div>
        <div class="card-body">
          <sigi-line-chart *ngIf="dailyChart().length; else emptyChart"
                           [data]="dailyChart()" color="var(--c2)" [moneyFormat]="false" />
          <ng-template #emptyChart>
            <sigi-empty icon="trending" title="Sin datos para esta semana"
                        sub="No hay movimientos registrados." />
          </ng-template>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3 class="card-title">Top productos de la semana</h3></div>
        <div class="card-body flush">
          <table *ngIf="topProducts().length; else emptyTop" class="tbl">
            <thead><tr>
              <th>#</th><th>Producto</th><th class="num">Unidades vendidas</th>
            </tr></thead>
            <tbody>
              <tr *ngFor="let p of topProducts(); let i = index">
                <td style="color:var(--fg-muted);font-weight:600;width:30px">{{ i + 1 }}</td>
                <td style="font-weight:500">{{ p.productName }}</td>
                <td class="num">{{ p.totalUnits }}</td>
              </tr>
            </tbody>
          </table>
          <ng-template #emptyTop>
            <sigi-empty icon="package" title="Sin ventas esta semana" sub="No hay productos vendidos." />
          </ng-template>
        </div>
      </div>
    </div>
  `,
})
export class ReportWeeklyComponent implements OnInit {
  report  = signal<WeeklyReportResponse | null>(null);
  loading = signal(false);
  week    = this.currentWeekStr();

  dailyChart = computed<ChartData[]>(() =>
    (this.report()?.dailyMovements ?? []).map(d => ({
      label: new Date(d.day).toLocaleDateString('es-CO', { weekday: 'short' }),
      value: d.unitsSold,
    }))
  );

  topProducts = computed(() => this.report()?.topProducts ?? []);

  peakDay = computed<string>(() => {
    const days = this.report()?.dailyMovements ?? [];
    if (!days.length) return '—';
    const peak = days.reduce((a, b) => a.unitsSold >= b.unitsSold ? a : b);
    return new Date(peak.day).toLocaleDateString('es-CO', { weekday: 'long' });
  });

  peakUnits = computed<number>(() => {
    const days = this.report()?.dailyMovements ?? [];
    if (!days.length) return 0;
    return Math.max(...days.map(d => d.unitsSold));
  });

  get weekLabel(): string {
    const r = this.report();
    if (!r) return this.week;
    const from = new Date(r.from).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
    const to   = new Date(r.to).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
    return `${from} – ${to}`;
  }

  constructor(private reportService: ReportService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.reportService.weekly(this.week).subscribe({
      next: r => { this.report.set(r); this.loading.set(false); },
      error: () => { this.report.set(null); this.loading.set(false); },
    });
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
