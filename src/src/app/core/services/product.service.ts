import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { PagedResponse, Product, ProductsQuery, StockResponse } from '../models/product.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private base = `${environment.apiUrl}/Product`;
  constructor(private http: HttpClient) {}

  getAll() {
    return this.http.get<Product[]>(`${this.base}/GetAllProducts`);
  }

  getById(id: string) {
    return this.http.get<Product>(`${this.base}/GetProductById`, { params: { id } });
  }

  getProducts(q: ProductsQuery) {
    let params = new HttpParams();
    if (q.name)     params = params.set('name', q.name);
    if (q.orderBy)  params = params.set('orderBy', q.orderBy);
    if (q.page)     params = params.set('page', q.page);
    if (q.pageSize) params = params.set('pageSize', q.pageSize);
    return this.http.get<PagedResponse<Product>>(`${this.base}/GetProducts`, { params });
  }

  getStock(id: string) {
    return this.http.get<StockResponse>(`${this.base}/GetProductStock`, { params: { id } });
  }

  getLowStock() {
    return this.http.get<Product[]>(`${this.base}/GetProductsLowStock`);
  }

  create(p: Partial<Product>) {
    return this.http.post<Product>(`${this.base}/CreateProduct`, p);
  }

  update(p: Product) {
    return this.http.put<Product>(`${this.base}/UpdateProduct`, p);
  }

  delete(id: string) {
    return this.http.delete(`${this.base}/DeleteProductById`, { params: { id } });
  }

  setAvailability(id: string, available: boolean) {
    return this.http.patch<Product>(`${this.base}/SetAvailability`, { id, available });
  }
}
