export interface SaleItem {
  productId: string;
  quantity: number;
}

export interface CreateSaleRequest {
  items: SaleItem[];
}

export interface SaleItemResult {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subTotal: number;
  stockBefore: number;
  stockAfter: number;
}

export interface SaleTransactionResponse {
  transactionId: string;
  date: string;
  sellerId?: string;
  totalItems: number;
  totalQuantity: number;
  totalAmount: number;
  items: SaleItemResult[];
}

export interface SalesSummaryResponse {
  totalTransactions: number;
  totalUnits: number;
  totalAmount: number;
}

export interface SellerTransactionRow {
  folio: string;
  date: string;
  totalQuantity: number;
  totalAmount: number;
  items: SaleItemResult[];
}

export interface SalesHistoryResponse {
  summary: SalesSummaryResponse;
  page: number;
  pageSize: number;
  totalCount: number;
  items: SellerTransactionRow[];
}
