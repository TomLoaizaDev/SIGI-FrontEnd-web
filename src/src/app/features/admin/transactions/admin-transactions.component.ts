import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../../core/services/report.service';
import { TransactionLogResponse, TransactionRow } from '../../../core/models/report.model';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'sigi-admin-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule, BadgeComponent, IconComponent, ModalComponent, EmptyStateComponent, CurrencyFormatPipe],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Transacciones</h1>
          <p class="page-sub">Historial unificado de ventas y entradas de stock.</p>
        </div>
        <div class="page-actions">
          <input class="input" type="date" [(ngModel)]="dateFilter"
                 (change)="onDateChange()" style="width:180px" />
          <button class="btn secondary" (click)="clearDate()">
            <sigi-icon name="x" /> Todas las fechas
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h3 class="card-title">Detalle de transacciones</h3>
            <p class="card-sub">{{ data()?.totalCount ?? 0 }} transacciones registradas</p>
          </div>
          <div class="seg">
            <button [class.active]="typeFilter() === 'all'"     (click)="setType('all')">Todas</button>
            <button [class.active]="typeFilter() === 'Venta'"   (click)="setType('Venta')">Ventas</button>
            <button [class.active]="typeFilter() === 'Entrada'" (click)="setType('Entrada')">Entradas</button>
          </div>
        </div>

        <div class="card-body flush">
          <ng-container *ngIf="!loading(); else spinner">
            <div *ngIf="rows().length; else emptyState" class="tbl-wrap">
              <table class="tbl">
                <thead><tr>
                  <th>Folio</th>
                  <th>Tipo</th>
                  <th>Fecha</th>
                  <th class="num">Ítems</th>
                  <th class="num">Total</th>
                  <th>Usuario</th>
                  <th></th>
                </tr></thead>
                <tbody>
                  <tr *ngFor="let tx of rows()">
                    <td class="mono" style="color:var(--fg-muted);font-weight:600">{{ tx.folio }}</td>
                    <td>
                      <sigi-badge [variant]="tx.type === 'Venta' ? 'info' : 'success'" [dot]="true">
                        {{ tx.type === 'Venta' ? 'Venta' : 'Entrada' }}
                      </sigi-badge>
                    </td>
                    <td>{{ tx.date | date:'dd/MM/yyyy HH:mm' }}</td>
                    <td class="num">{{ tx.itemCount }}</td>
                    <td class="num" style="font-weight:600">{{ tx.totalAmount | sigiCurrency }}</td>
                    <td style="color:var(--fg-muted)">{{ tx.userName }}</td>
                    <td>
                      <button class="btn ghost sm" (click)="selectedTx.set(tx)">
                        <sigi-icon name="search" /> Ver detalle
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <ng-template #emptyState>
              <sigi-empty icon="receipt" title="Sin transacciones"
                          sub="No hay movimientos para el período seleccionado." />
            </ng-template>
          </ng-container>

          <ng-template #spinner>
            <div style="padding:40px;text-align:center;color:var(--fg-muted)">Cargando…</div>
          </ng-template>

          <div *ngIf="totalPages() > 1"
               style="padding:10px 16px;display:flex;align-items:center;justify-content:space-between;
                      border-top:1px solid var(--border-soft);font-size:12px;color:var(--fg-muted)">
            <span>Página {{ page() }} de {{ totalPages() }}</span>
            <div style="display:flex;gap:4px">
              <button class="btn ghost sm" [disabled]="page() <= 1" (click)="prevPage()">
                <sigi-icon name="chevL" /> Anterior
              </button>
              <button class="btn ghost sm" [disabled]="page() >= totalPages()" (click)="nextPage()">
                Siguiente <sigi-icon name="chevR" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Modal de detalle ─────────────────────────────────────── -->
    <sigi-modal
      [open]="!!selectedTx()"
      [title]="'Transacción ' + (selectedTx()?.folio ?? '')"
      [sub]="txModalSub()"
      (close)="selectedTx.set(null)">

      <div *ngIf="selectedTx() as tx">
        <!-- KPI chips -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:20px">
          <div style="border:1px solid var(--border-soft);border-radius:8px;padding:10px 14px">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--fg-muted);margin-bottom:4px">Tipo</div>
            <div style="font-weight:600">{{ tx.type === 'Venta' ? 'Venta' : 'Entrada' }}</div>
          </div>
          <div style="border:1px solid var(--border-soft);border-radius:8px;padding:10px 14px">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--fg-muted);margin-bottom:4px">Ítems</div>
            <div style="font-weight:600">{{ tx.itemCount }}</div>
          </div>
          <div style="border:1px solid var(--border-soft);border-radius:8px;padding:10px 14px">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--fg-muted);margin-bottom:4px">Total</div>
            <div style="font-weight:600">{{ tx.totalAmount | sigiCurrency }}</div>
          </div>
        </div>

        <!-- Items table -->
        <table class="tbl" style="width:100%">
          <thead><tr>
            <th>Producto</th>
            <th class="num">Precio</th>
            <th class="num">Cant.</th>
            <th class="num">Subtotal</th>
          </tr></thead>
          <tbody>
            <tr *ngFor="let item of tx.items">
              <td style="font-weight:500">{{ item.productName }}</td>
              <td class="num" style="color:var(--fg-muted)">{{ item.unitPrice | sigiCurrency }}</td>
              <td class="num">{{ item.quantity }}</td>
              <td class="num" style="font-weight:600">{{ item.subTotal | sigiCurrency }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr style="border-top:2px solid var(--border-soft)">
              <td colspan="3"
                  style="padding:10px 12px;font-size:12px;color:var(--fg-muted);text-align:right">
                Total transacción
              </td>
              <td class="num" style="padding:10px 12px;font-weight:700;font-size:15px">
                {{ tx.totalAmount | sigiCurrency }}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div slot="footer">
        <button class="btn secondary" (click)="selectedTx.set(null)">Cerrar</button>
      </div>
    </sigi-modal>
  `,
})
export class AdminTransactionsComponent implements OnInit {
  data       = signal<TransactionLogResponse | null>(null);
  loading    = signal(false);
  selectedTx = signal<TransactionRow | null>(null);
  typeFilter = signal<'all' | 'Venta' | 'Entrada'>('all');
  page       = signal(1);
  dateFilter = '';

  rows       = computed(() => this.data()?.items ?? []);
  totalPages = computed(() => {
    const d = this.data();
    if (!d || d.pageSize === 0) return 1;
    return Math.ceil(d.totalCount / d.pageSize);
  });

  txModalSub = computed(() => {
    const tx = this.selectedTx();
    if (!tx) return '';
    const tipo = tx.type === 'Venta' ? 'Venta' : 'Entrada';
    const fecha = new Date(tx.date).toLocaleString('es-CO', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
    return `${tipo} · ${fecha} · ${tx.userName}`;
  });

  constructor(private reportService: ReportService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    const type = this.typeFilter();
    this.reportService.transactions({
      date:     this.dateFilter || undefined,
      type:     type === 'all' ? undefined : type,
      page:     this.page(),
      pageSize: 50,
    }).subscribe({
      next: res => { this.data.set(res); this.loading.set(false); },
      error: () => { this.data.set(null); this.loading.set(false); },
    });
  }

  setType(t: 'all' | 'Venta' | 'Entrada') {
    this.typeFilter.set(t);
    this.page.set(1);
    this.load();
  }

  onDateChange() { this.page.set(1); this.load(); }

  clearDate() {
    this.dateFilter = '';
    this.page.set(1);
    this.load();
  }

  prevPage() { this.page.update(p => p - 1); this.load(); }
  nextPage() { this.page.update(p => p + 1); this.load(); }
}
