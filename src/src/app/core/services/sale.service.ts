import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  CreateSaleRequest, SaleTransactionResponse,
  SellerTransactionRow, SalesHistoryResponse,
} from '../models/sale.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SaleService {
  private base = `${environment.apiUrl}/Sale`;
  constructor(private http: HttpClient) {}

  createSale(req: CreateSaleRequest) {
    return this.http.post<SaleTransactionResponse>(`${this.base}/CreateSale`, req);
  }

  recentSales(limit = 6) {
    return this.http.get<SellerTransactionRow[]>(`${this.base}/RecentSales`, {
      params: { limit },
    });
  }

  salesHistory(params?: { date?: string; page?: number; pageSize?: number }) {
    let p = new HttpParams();
    if (params?.date)     p = p.set('date', params.date);
    if (params?.page)     p = p.set('page', params.page!);
    if (params?.pageSize) p = p.set('pageSize', params.pageSize!);
    return this.http.get<SalesHistoryResponse>(`${this.base}/SalesHistory`, { params: p });
  }

  exportSales(date?: string) {
    let p = new HttpParams();
    if (date) p = p.set('date', date);
    return this.http.get(`${this.base}/ExportSales`, { params: p, responseType: 'blob' });
  }
}
