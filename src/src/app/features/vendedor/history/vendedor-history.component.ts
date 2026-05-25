import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SaleService } from '../../../core/services/sale.service';
import { ToastService } from '../../../core/services/toast.service';
import { SettingsService } from '../../../core/services/settings.service';
import { SalesHistoryResponse, SellerTransactionRow } from '../../../core/models/sale.model';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'sigi-vendedor-history',
  standalone: true,
  imports: [CommonModule, FormsModule, KpiCardComponent, IconComponent, ModalComponent, EmptyStateComponent, CurrencyFormatPipe],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Mis ventas</h1>
          <p class="page-sub">Historial completo de tus transacciones.</p>
        </div>
        <div class="page-actions">
          <button class="btn secondary" (click)="setToday()">Hoy</button>
          <button class="btn secondary" (click)="setThisWeek()">Esta semana</button>
          <input class="input" type="date" [(ngModel)]="dateFilter" (change)="onDateChange()"
                 style="width:180px" />
          <button class="btn secondary" (click)="clearDate()">
            <sigi-icon name="x" /> Todas
          </button>
          <button class="btn secondary" [disabled]="exporting()" (click)="exportPdf()">
            <sigi-icon name="download" /> {{ exporting() ? 'Generando…' : 'Exportar PDF' }}
          </button>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:16px">
        <sigi-kpi label="Transacciones"   [value]="data()?.summary?.totalTransactions ?? '—'" />
        <sigi-kpi label="Unidades vendidas" [value]="data()?.summary?.totalUnits ?? '—'" />
        <sigi-kpi label="Total facturado"
                  [value]="data()?.summary ? settings.formatCurrency(data()!.summary.totalAmount) : '—'" />
      </div>

      <div class="card">
        <div class="card-body flush">
          <ng-container *ngIf="!loading(); else spinner">
            <div *ngIf="rows().length; else emptyState" class="tbl-wrap">
              <table class="tbl">
                <thead><tr>
                  <th>Folio</th><th>Fecha</th><th>Productos</th>
                  <th class="num">Cant.</th><th class="num">Total</th><th></th>
                </tr></thead>
                <tbody>
                  <tr *ngFor="let s of rows()">
                    <td class="mono" style="color:var(--fg-muted)">{{ s.folio }}</td>
                    <td>{{ s.date | date:'dd/MM/yyyy HH:mm' }}</td>
                    <td style="font-weight:500">
                      {{ s.items.length === 1 ? s.items[0].productName : s.items.length + ' productos' }}
                    </td>
                    <td class="num">{{ s.totalQuantity }}</td>
                    <td class="num" style="font-weight:600">{{ s.totalAmount | sigiCurrency }}</td>
                    <td>
                      <button class="btn ghost sm" (click)="selectedSale.set(s)">
                        <sigi-icon name="search" /> Ver detalle
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #emptyState>
              <sigi-empty icon="receipt" title="Sin ventas"
                          sub="No hay ventas registradas para el período seleccionado." />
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

    <!-- ── Modal de detalle de venta ────────────────────────────── -->
    <sigi-modal
      [open]="!!selectedSale()"
      [title]="'Transacción ' + (selectedSale()?.folio ?? '')"
      [sub]="saleModalSub()"
      (close)="selectedSale.set(null)">

      <div *ngIf="selectedSale() as sale">
        <!-- KPI chips -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:20px">
          <div style="border:1px solid var(--border-soft);border-radius:8px;padding:10px 14px">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--fg-muted);margin-bottom:4px">Tipo</div>
            <div style="font-weight:600">Venta</div>
          </div>
          <div style="border:1px solid var(--border-soft);border-radius:8px;padding:10px 14px">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--fg-muted);margin-bottom:4px">Ítems</div>
            <div style="font-weight:600">{{ sale.items.length }}</div>
          </div>
          <div style="border:1px solid var(--border-soft);border-radius:8px;padding:10px 14px">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--fg-muted);margin-bottom:4px">Total</div>
            <div style="font-weight:600">{{ sale.totalAmount | sigiCurrency }}</div>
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
            <tr *ngFor="let item of sale.items">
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
                {{ sale.totalAmount | sigiCurrency }}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div slot="footer">
        <button class="btn secondary" (click)="exportPdfSingle(selectedSale()!)"
                [disabled]="exporting()">
          <sigi-icon name="download" /> Exportar
        </button>
        <button class="btn primary" (click)="selectedSale.set(null)">Cerrar</button>
      </div>
    </sigi-modal>
  `,
})
export class VendedorHistoryComponent implements OnInit {
  data        = signal<SalesHistoryResponse | null>(null);
  loading     = signal(false);
  exporting   = signal(false);
  page        = signal(1);
  selectedSale = signal<SellerTransactionRow | null>(null);
  dateFilter  = '';

  rows       = computed(() => this.data()?.items ?? []);
  totalPages = computed(() => {
    const d = this.data();
    if (!d || d.pageSize === 0) return 1;
    return Math.ceil(d.totalCount / d.pageSize);
  });

  saleModalSub = computed(() => {
    const s = this.selectedSale();
    if (!s) return '';
    const fecha = new Date(s.date).toLocaleString('es-CO', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
    return `Venta · ${fecha}`;
  });

  constructor(private saleService: SaleService, private toast: ToastService, public settings: SettingsService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.saleService.salesHistory({
      date:     this.dateFilter || undefined,
      page:     this.page(),
      pageSize: 20,
    }).subscribe({
      next: res => { this.data.set(res); this.loading.set(false); },
      error: () => { this.data.set(null); this.loading.set(false); },
    });
  }

  clearDate()    { this.dateFilter = ''; this.page.set(1); this.load(); }
  onDateChange() { this.page.set(1); this.load(); }

  setToday() {
    this.dateFilter = new Date().toISOString().split('T')[0];
    this.page.set(1);
    this.load();
  }

  setThisWeek() {
    const now = new Date();
    const day = now.getDay() || 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - day + 1);
    this.dateFilter = monday.toISOString().split('T')[0];
    this.page.set(1);
    this.load();
  }

  prevPage() { this.page.update(p => p - 1); this.load(); }
  nextPage() { this.page.update(p => p + 1); this.load(); }

  exportPdf() {
    this.exporting.set(true);
    this.saleService.exportSales(this.dateFilter || undefined).subscribe({
      next: blob => { this.triggerDownload(blob, this.dateFilter || 'ventas'); this.exporting.set(false); },
      error: () => { this.toast.show('No hay ventas para exportar.', 'error'); this.exporting.set(false); },
    });
  }

  exportPdfSingle(sale: SellerTransactionRow) {
    const date = new Date(sale.date).toISOString().split('T')[0];
    this.exporting.set(true);
    this.saleService.exportSales(date).subscribe({
      next: blob => { this.triggerDownload(blob, sale.folio); this.exporting.set(false); },
      error: () => { this.toast.show('Error al exportar.', 'error'); this.exporting.set(false); },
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
}
