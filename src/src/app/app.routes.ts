import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(m => m.LoginComponent),
  },

  // ── Vendedor shell ──────────────────────────────────────────────────
  {
    path: 'vendedor',
    canActivate: [authGuard, roleGuard('Vendedor', 'Administrador')],
    loadComponent: () =>
      import('./layout/shell/shell.component').then(m => m.ShellComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/vendedor/dashboard/vendedor-dashboard.component').then(
            m => m.VendedorDashboardComponent,
          ),
      },
      {
        path: 'stock',
        loadComponent: () =>
          import('./features/vendedor/stock/vendedor-stock.component').then(
            m => m.VendedorStockComponent,
          ),
      },
      {
        path: 'sell',
        loadComponent: () =>
          import('./features/vendedor/sell/vendedor-sell.component').then(
            m => m.VendedorSellComponent,
          ),
      },
      {
        path: 'history',
        loadComponent: () =>
          import('./features/vendedor/history/vendedor-history.component').then(
            m => m.VendedorHistoryComponent,
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/app-settings.component').then(
            m => m.AppSettingsComponent,
          ),
      },
    ],
  },

  // ── Bodega shell ────────────────────────────────────────────────────
  {
    path: 'bodega',
    canActivate: [authGuard, roleGuard('OperadorBodega', 'Administrador')],
    loadComponent: () =>
      import('./layout/shell/shell.component').then(m => m.ShellComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/bodega/dashboard/bodega-dashboard.component').then(
            m => m.BodegaDashboardComponent,
          ),
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/bodega/products/bodega-products.component').then(
            m => m.BodegaProductsComponent,
          ),
      },
      {
        path: 'entry',
        loadComponent: () =>
          import('./features/bodega/entry/bodega-entry.component').then(
            m => m.BodegaEntryComponent,
          ),
      },
      {
        path: 'low-stock',
        loadComponent: () =>
          import('./features/bodega/low-stock/bodega-low-stock.component').then(
            m => m.BodegaLowStockComponent,
          ),
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/bodega/categories/bodega-categories.component').then(
            m => m.BodegaCategoriesComponent,
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/app-settings.component').then(
            m => m.AppSettingsComponent,
          ),
      },
    ],
  },

  // ── Admin shell ─────────────────────────────────────────────────────
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard('Administrador')],
    loadComponent: () =>
      import('./layout/shell/shell.component').then(m => m.ShellComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/dashboard/admin-dashboard.component').then(
            m => m.AdminDashboardComponent,
          ),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/admin/users/admin-users.component').then(
            m => m.AdminUsersComponent,
          ),
      },
      {
        path: 'transactions',
        loadComponent: () =>
          import('./features/admin/transactions/admin-transactions.component').then(
            m => m.AdminTransactionsComponent,
          ),
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/admin/reports/admin-reports.component').then(
            m => m.AdminReportsComponent,
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/app-settings.component').then(
            m => m.AppSettingsComponent,
          ),
      },
    ],
  },

  // Fallback
  { path: '**', redirectTo: 'login' },
];
