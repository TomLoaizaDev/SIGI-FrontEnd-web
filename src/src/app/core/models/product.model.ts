export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  quantity: number;
  description?: string;
  available: boolean;
  createdAt: string;
  updatedAt?: string;
  minimumStock: number;
  category?: Category;
}

export interface StockResponse {
  productoId: string;
  name: string;
  quantity: number;
  available: boolean;
  alertaStockBajo: boolean;
}

export interface PagedResponse<T> {
  items: T[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

export interface ProductsQuery {
  name?: string;
  orderBy?: 'nombre' | 'precio' | 'cantidad';
  page?: number;
  pageSize?: number;
}
