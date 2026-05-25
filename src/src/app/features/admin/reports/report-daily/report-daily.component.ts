import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../../../core/services/report.service';
import { DailyReportResponse, MovementDetail } from '../../../../core/models/report.model';
import { KpiCardComponent } from '../../../../shared/components/kpi-card/kpi-card.component';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'sigi-report-daily',
  standalone: true,
  imports: [CommonModule, FormsModule, KpiCardComponent, BadgeComponent, EmptyStateComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div><h1 class="page-title">Reporte diario</h1><p class="page-sub">{{ dateLabel }}</p></div>
        <div class="page-actions">
          <input class="input" type="date" [(ngModel)]="date" (change)="load()" style="width:180px" />
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:20px">
        <sigi-kpi label="Unidades vendidas" icon="cart"
                  [value]="report()?.totalUnitsSold ?? '—'" deltaLabel="salidas por ventas" />
        <sigi-kpi label="Unidades ingresadas" icon="upload"
                  [value]="report()?.totalUnitsEntered ?? '—'" deltaLabel="entradas a bodega" />
        <sigi-kpi label="Movimientos" icon="receipt"
                  [value]="report()?.movements?.length ?? '—'" deltaLabel="registros del día" />
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h3 class="card-title">Movimientos del día</h3>
            <p class="card-sub">{{ report()?.movements?.length ?? 0 }} registros</p>
          </div>
          <div class="seg">
            <button [class.active]="filter()==='all'"       (click)="filter.set('all')">Todos</button>
            <button [class.active]="filter()==='Venta'"     (click)="filter.set('Venta')">Ventas</button>
            <button [class.active]="filter()==='EntradaStock'" (click)="filter.set('EntradaStock')">Entradas</button>
          </div>
        </div>
        <div class="card-body flush">
          <ng-container *ngIf="!loading(); else spinner">
            <div *ngIf="filteredMovements().length; else emptyState" class="tbl-wrap">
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
            <ng-template #emptyState>
              <sigi-empty icon="receipt" title="Sin movimientos"
                          sub="No hay registros para este día." />
            </ng-template>
          </ng-container>
          <ng-template #spinner>
            <div style="padding:40px;text-align:center;color:var(--fg-muted)">Cargando…</div>
          </ng-template>
        </div>
      </div>
    </div>
  `,
})
export class ReportDailyComponent implements OnInit {
  report  = signal<DailyReportResponse | null>(null);
  loading = signal(false);
  filter  = signal<'all' | 'Venta' | 'EntradaStock'>('all');
  date    = new Date().toISOString().split('T')[0];

  filteredMovements = computed<MovementDetail[]>(() => {
    const movements = this.report()?.movements ?? [];
    const f = this.filter();
    return f === 'all' ? movements : movements.filter(m => m.type === f);
  });

  get dateLabel(): string {
    return new Date(this.date + 'T12:00:00').toLocaleDateString('es-CO', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
  }

  constructor(private reportService: ReportService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.reportService.daily(this.date).subscribe({
      next: r => { this.report.set(r); this.loading.set(false); },
      error: () => { this.report.set(null); this.loading.set(false); },
    });
  }
}
