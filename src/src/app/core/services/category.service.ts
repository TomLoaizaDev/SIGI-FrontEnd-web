import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Category } from '../models/product.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private base = `${environment.apiUrl}/Category`;
  constructor(private http: HttpClient) {}

  getAll() {
    return this.http.get<Category[]>(`${this.base}/GetAllCategories`);
  }

  getById(id: string) {
    return this.http.get<Category>(`${this.base}/GetCategoryById`, { params: { id } });
  }

  create(name: string) {
    return this.http.post<Category>(`${this.base}/CreateCategory`, { name });
  }

  update(id: string, name: string) {
    return this.http.put<Category>(`${this.base}/UpdateCategory`, { id, name });
  }

  delete(id: string) {
    return this.http.delete(`${this.base}/DeleteCategory`, { params: { id } });
  }
}
