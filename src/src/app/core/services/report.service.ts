import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  DailyReportResponse, WeeklyReportResponse, MonthlyReportResponse,
  TopProductsResponse, TransactionLogResponse,
  InventoryValueResponse, StockRotationResponse,
  ProductActivityResponse, OperatorActivityResponse,
} from '../models/report.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private base = `${environment.apiUrl}/Report`;
  constructor(private http: HttpClient) {}

  // ── Temporales ────────────────────────────────────────────────────

  daily(date?: string) {
    let params = new HttpParams();
    if (date) params = params.set('date', date);
    return this.http.get<DailyReportResponse>(`${this.base}/Daily`, { params });
  }

  weekly(week?: string) {
    let params = new HttpParams();
    if (week) params = params.set('week', week);
    return this.http.get<WeeklyReportResponse>(`${this.base}/Weekly`, { params });
  }

  monthly(month?: string) {
    let params = new HttpParams();
    if (month) params = params.set('month', month);
    return this.http.get<MonthlyReportResponse>(`${this.base}/Monthly`, { params });
  }

  // ── Transacciones y top productos ─────────────────────────────────

  transactions(params?: { date?: string; type?: 'Venta' | 'Entrada'; page?: number; pageSize?: number }) {
    let p = new HttpParams();
    if (params?.date)     p = p.set('date', params.date);
    if (params?.type)     p = p.set('type', params.type);
    p = p.set('page',     String(params?.page     ?? 1));
    p = p.set('pageSize', String(params?.pageSize ?? 50));
    return this.http.get<TransactionLogResponse>(`${this.base}/Transactions`, { params: p });
  }

  topProducts(days = 7, limit = 5) {
    return this.http.get<TopProductsResponse>(`${this.base}/TopProducts`, {
      params: { days, limit },
    });
  }

  // ── R2: Valor del inventario ──────────────────────────────────────

  inventoryValue(includeZeroStock = false) {
    const params = new HttpParams().set('includeZeroStock', String(includeZeroStock));
    return this.http.get<InventoryValueResponse>(`${this.base}/InventoryValue`, { params });
  }

  // ── R3: Rotación de stock ─────────────────────────────────────────

  stockRotation(from: string, to: string, includeNoMovement = true) {
    const params = new HttpParams()
      .set('from', from)
      .set('to', to)
      .set('includeNoMovement', String(includeNoMovement));
    return this.http.get<StockRotationResponse>(`${this.base}/StockRotation`, { params });
  }

  // ── R6: Historial de actividad de productos ───────────────────────

  productActivity(opts: { productId: string; from?: string; to?: string; page?: number; pageSize?: number }) {
    let params = new HttpParams().set('productId', opts.productId);
    if (opts.from)     params = params.set('from', opts.from);
    if (opts.to)       params = params.set('to', opts.to);
    params = params.set('page',     String(opts.page     ?? 1));
    params = params.set('pageSize', String(opts.pageSize ?? 50));
    return this.http.get<ProductActivityResponse>(`${this.base}/ProductActivity`, { params });
  }

  // ── R7: Rendimiento por operador ──────────────────────────────────

  operatorActivity(opts: { from: string; to: string; userId?: string }) {
    let params = new HttpParams().set('from', opts.from).set('to', opts.to);
    if (opts.userId) params = params.set('userId', opts.userId);
    return this.http.get<OperatorActivityResponse>(`${this.base}/OperatorActivity`, { params });
  }

  // ── R8: Exportación PDF ───────────────────────────────────────────

  exportDailyPdf(date?: string) {
    let params = new HttpParams();
    if (date) params = params.set('date', date);
    return this.http.get(`${this.base}/ExportDailyPdf`, { params, responseType: 'blob' });
  }

  exportWeeklyPdf(week?: string) {
    let params = new HttpParams();
    if (week) params = params.set('week', week);
    return this.http.get(`${this.base}/ExportWeeklyPdf`, { params, responseType: 'blob' });
  }

  exportMonthlyPdf(month?: string) {
    let params = new HttpParams();
    if (month) params = params.set('month', month);
    return this.http.get(`${this.base}/ExportMonthlyPdf`, { params, responseType: 'blob' });
  }

  exportInventoryValuePdf() {
    return this.http.get(`${this.base}/ExportInventoryValuePdf`, { responseType: 'blob' });
  }
}
