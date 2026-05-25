import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CreateStockEntryRequest, StockEntryResponse } from '../models/stock.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class StockService {
  private base = `${environment.apiUrl}/Stock`;
  constructor(private http: HttpClient) {}

  createEntry(req: CreateStockEntryRequest) {
    return this.http.post<StockEntryResponse>(`${this.base}/CreateEntry`, req);
  }

  recentEntries(limit = 5) {
    return this.http.get<StockEntryResponse[]>(`${this.base}/RecentEntries`, { params: { limit } });
  }
}
