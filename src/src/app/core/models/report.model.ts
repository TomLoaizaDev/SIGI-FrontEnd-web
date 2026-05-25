export interface MovementDetail {
  type: 'Venta' | 'EntradaStock';
  productId: string;
  productName: string;
  quantity: number;
  resultingStock: number;
  date: string;
}

export interface TopProductItem {
  rank: number;
  productId: string;
  productName: string;
  unitsSold: number;
  revenue: number;
  trendPercent: number | null;
  trendDirection: 'up' | 'down' | 'neutral';
}

export interface TopProductsResponse {
  period: string;
  from: string;
  to: string;
  items: TopProductItem[];
}

export interface HourlySalesSummary {
  hour: number;
  amount: number;
}

export interface VendorSalesSummary {
  vendorName: string;
  initials: string;
  salesCount: number;
  totalAmount: number;
  sharePct: number;
}

export interface TransactionItemRow {
  productName: string;
  unitPrice: number;
  quantity: number;
  subTotal: number;
}

export interface TransactionRow {
  folio: string;
  type: 'Venta' | 'Entrada';
  date: string;
  itemCount: number;
  totalAmount: number;
  userName: string;
  items: TransactionItemRow[];
}

export interface TransactionLogResponse {
  totalCount: number;
  page: number;
  pageSize: number;
  items: TransactionRow[];
}

export interface DailyReportResponse {
  date: string;
  totalUnitsSold: number;
  totalUnitsEntered: number;
  movements: MovementDetail[];
  // campos enriquecidos (opcionales hasta que el backend los implemente)
  totalSalesAmount?: number;
  salesVsYesterdayPct?: number | null;
  totalEntriesValue?: number;
  totalTransactions?: number;
  transactionsVsYesterdayPct?: number | null;
  totalProductsMoved?: number;
  uniqueProductsMoved?: number;
  hourlySales?: HourlySalesSummary[];
  salesByVendor?: VendorSalesSummary[];
}

export interface DailyMovementSummary {
  day: string;
  unitsSold: number;
  unitsEntered: number;
  totalMovements: number;
  totalSalesAmount?: number;
}

export interface TopProduct {
  productId: string;
  productName: string;
  totalUnits: number;
}

export interface WeeklyTotals {
  totalUnitsSold: number;
  totalUnitsEntered: number;
  totalMovements: number;
  totalSalesAmount?: number;
}

export interface WeeklyReportResponse {
  week: string;
  from: string;
  to: string;
  totals: WeeklyTotals;
  dailyMovements: DailyMovementSummary[];
  topProducts: TopProduct[];
}

export interface WeeklySummary {
  weekNumber: number;
  from: string;
  to: string;
  unitsSold: number;
  unitsEntered: number;
  totalSalesAmount?: number;
}

export interface MonthlyComparison {
  previousMonth: string;
  previousMonthUnitsSold: number;
  currentMonthUnitsSold: number;
  previousMonthUnitsEntered: number;
  currentMonthUnitsEntered: number;
  salesVariationPct: number;
  entriesVariationPct: number;
  previousMonthSalesAmount?: number;
  currentMonthSalesAmount?: number;
  salesAmountVariationPct?: number;
}

export interface MonthlyTotals {
  totalUnitsSold: number;
  totalUnitsEntered: number;
  totalMovements: number;
  totalSalesAmount?: number;
}

export interface MonthlyReportResponse {
  month: string;
  totals: MonthlyTotals;
  weeklySummary: WeeklySummary[];
  topHighRotation: TopProduct[];
  topLowRotation: TopProduct[];
  previousMonthComparison: MonthlyComparison;
}

// ── R2: Valor del inventario ──────────────────────────────────────────────

export interface InventoryCategoryItem {
  categoryId: string;
  categoryName: string;
  products: number;
  units: number;
  value: number;
  sharePct: number;
}

export interface InventoryAtRiskItem {
  productId: string;
  productName: string;
  categoryName: string;
  quantity: number;
  minimumStock: number;
  unitPrice: number;
  value: number;
}

export interface InventoryValueResponse {
  totalValue: number;
  totalProducts: number;
  totalUnits: number;
  byCategory: InventoryCategoryItem[];
  atRisk: InventoryAtRiskItem[];
}

// ── R3: Rotación de stock ─────────────────────────────────────────────────

export type RotationClassification = 'Alta' | 'Media' | 'Baja' | 'Sin movimiento';

export interface StockRotationItem {
  productId: string;
  productName: string;
  categoryName: string;
  available: boolean;
  unitsIn: number;
  unitsOut: number;
  currentStock: number;
  rotationRatio: number;
  classification: RotationClassification;
  lastSaleDate: string | null;
  lastRestockDate: string | null;
}

export interface StockRotationResponse {
  from: string;
  to: string;
  totalItems: number;
  items: StockRotationItem[];
}

// ── R6: Historial de actividad de productos ───────────────────────────────

export type ProductActivityAction = 'Create' | 'Update' | 'Delete' | 'SetAvailability';

export interface ProductActivityEvent {
  date: string;
  action: ProductActivityAction;
  table: string;
  userName: string | null;
  detail: string;
}

export interface ProductActivityResponse {
  totalCount: number;
  page: number;
  pageSize: number;
  events: ProductActivityEvent[];
}

// ── R7: Rendimiento por operador ──────────────────────────────────────────

export interface OperatorActivityItem {
  userId: string;
  userName: string;
  fullName: string;
  salesCount: number;
  totalSalesAmount: number;
  uniqueProducts: number;
  stockEntriesCount: number;
  totalUnitsEntered: number;
  totalEntriesValue: number;
}

export interface OperatorActivityResponse {
  from: string;
  to: string;
  operators: OperatorActivityItem[];
}
