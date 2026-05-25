export interface CreateStockEntryRequest {
  productId: string;
  quantity: number;
}

export interface StockEntryResponse {
  id: string;
  productId: string;
  productName: string;
  enteredQuantity: number;
  stockAnterior: number;
  resultingStock: number;
  date: string;
}
