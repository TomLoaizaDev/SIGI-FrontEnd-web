import {
  Component, Output, EventEmitter,
  OnInit, OnDestroy, ElementRef, HostListener, signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { ProductService } from '../../../core/services/product.service';
import { AuthService } from '../../../core/services/auth.service';
import { SettingsService } from '../../../core/services/settings.service';
import { Product } from '../../../core/models/product.model';
import { UserApiResponse } from '../../../core/models/auth.model';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

const CRUMBS: Record<string, string> = {
  '/vendedor/dashboard':    'Inicio',
  '/vendedor/sell':         'Nueva venta',
  '/vendedor/stock':        'Consultar stock',
  '/vendedor/history':      'Mis ventas',
  '/vendedor/settings':     'Configuración',
  '/bodega/dashboard':      'Bodega · Inicio',
  '/bodega/products':       'Productos',
  '/bodega/entry':          'Registrar entrada',
  '/bodega/low-stock':      'Stock bajo',
  '/bodega/categories':     'Categorías',
  '/bodega/settings':       'Configuración',
  '/admin/dashboard':       'Dashboard',
  '/admin/users':           'Usuarios',
  '/admin/transactions':    'Transacciones',
  '/admin/reports':         'Reportes',
  '/admin/settings':        'Configuración',
};

interface SearchResult {
  type: 'product' | 'user';
  id: string;
  title: string;
  sub: string;
  route: string;
}

interface Notification {
  id: string;
  icon: string;
  title: string;
  body: string;
  level: 'danger' | 'warning' | 'info';
  route: string;
}

@Component({
  selector: 'sigi-topbar',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, AvatarComponent, CurrencyFormatPipe],
  template: `
    <header class="topbar">
      <!-- Breadcrumb -->
      <div class="tb-crumb">
        <span>SIGI</span>
        <sigi-icon name="chevR" [size]="12" class="sep" />
        <b>{{ crumb }}</b>
      </div>

      <!-- ── Search ──────────────────────────────────────────────── -->
      <div class="tb-search" style="position:relative">
        <sigi-icon name="search" />
        <input
          [value]="searchQuery()"
          (input)="onSearchInput($any($event.target).value)"
          (focus)="onSearchFocus()"
          placeholder="Buscar productos, ventas, usuarios…" />
        <kbd *ngIf="!searchQuery()">⌘K</kbd>
        <button *ngIf="searchQuery()" class="btn ghost sm"
                style="padding:2px 4px;margin-right:-4px"
                (click)="clearSearch()">
          <sigi-icon name="x" [size]="12" />
        </button>

        <!-- Results dropdown -->
        <div *ngIf="showSearch() && searchQuery().length >= 2"
             style="position:absolute;top:calc(100% + 6px);left:0;right:0;
                    background:var(--bg-card);border:1px solid var(--border-soft);
                    border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14);
                    z-index:500;overflow:hidden;max-height:380px;overflow-y:auto">

          <div *ngIf="searching()"
               style="padding:20px;text-align:center;font-size:13px;color:var(--fg-muted)">
            Buscando…
          </div>

          <ng-container *ngIf="!searching()">
            <!-- Products -->
            <div *ngIf="searchResults().products.length">
              <div style="padding:8px 14px 4px;font-size:10px;font-weight:700;
                          text-transform:uppercase;letter-spacing:.06em;color:var(--fg-muted)">
                Productos
              </div>
              <button *ngFor="let p of searchResults().products"
                      (click)="goResult(productRoute(), p.id)"
                      style="width:100%;display:flex;align-items:center;gap:10px;
                             padding:9px 14px;background:none;border:none;cursor:pointer;
                             text-align:left;transition:background .1s"
                      onmouseenter="this.style.background='var(--bg-soft)'"
                      onmouseleave="this.style.background='none'">
                <div style="width:30px;height:30px;border-radius:6px;background:var(--bg-soft);
                            display:grid;place-items:center;flex-shrink:0">
                  <sigi-icon name="package" [size]="14" />
                </div>
                <div style="flex:1;min-width:0">
                  <div style="font-size:13px;font-weight:500;white-space:nowrap;
                              overflow:hidden;text-overflow:ellipsis">{{ p.name }}</div>
                  <div style="font-size:11px;color:var(--fg-muted)">
                    Stock: {{ p.quantity }} · {{ p.price | sigiCurrency }}
                  </div>
                </div>
                <span *ngIf="p.quantity <= p.minimumStock"
                      style="font-size:10px;font-weight:600;color:var(--c-danger);
                             background:rgba(239,68,68,.08);padding:2px 6px;border-radius:4px">
                  Stock bajo
                </span>
              </button>
            </div>

            <!-- Users (admin only) -->
            <div *ngIf="searchResults().users.length">
              <div style="height:1px;background:var(--border-soft);margin:2px 0"></div>
              <div style="padding:8px 14px 4px;font-size:10px;font-weight:700;
                          text-transform:uppercase;letter-spacing:.06em;color:var(--fg-muted)">
                Usuarios
              </div>
              <button *ngFor="let u of searchResults().users"
                      (click)="goResult('/admin/users', u.id)"
                      style="width:100%;display:flex;align-items:center;gap:10px;
                             padding:9px 14px;background:none;border:none;cursor:pointer;
                             text-align:left;transition:background .1s"
                      onmouseenter="this.style.background='var(--bg-soft)'"
                      onmouseleave="this.style.background='none'">
                <sigi-avatar [name]="u.firstName + ' ' + u.lastName" />
                <div style="flex:1;min-width:0">
                  <div style="font-size:13px;font-weight:500">
                    {{ u.firstName }} {{ u.lastName }}
                  </div>
                  <div style="font-size:11px;color:var(--fg-muted)">
                    &#64;{{ u.username }} · {{ u.roles[0] }}
                  </div>
                </div>
              </button>
            </div>

            <!-- Empty -->
            <div *ngIf="!searchResults().products.length && !searchResults().users.length"
                 style="padding:20px;text-align:center;font-size:13px;color:var(--fg-muted)">
              Sin resultados para "{{ searchQuery() }}"
            </div>
          </ng-container>
        </div>
      </div>

      <!-- Theme -->
      <button class="tb-btn" [title]="settings.theme() === 'dark' ? 'Modo claro' : 'Modo oscuro'"
              (click)="toggleTheme()">
        <sigi-icon [name]="settings.theme() === 'dark' ? 'sun' : 'moon'" />
      </button>

      <!-- ── Notifications ────────────────────────────────────────── -->
      <div style="position:relative">
        <button class="tb-btn" title="Notificaciones" (click)="toggleNotifs($event)">
          <sigi-icon name="bell" />
          <span *ngIf="notifications().length" class="dot"
                style="position:absolute;top:6px;right:6px;width:8px;height:8px;
                       border-radius:50%;background:var(--c-danger);border:2px solid var(--bg-card)">
          </span>
        </button>

        <!-- Notification panel -->
        <div *ngIf="showNotifs()"
             style="position:absolute;top:calc(100% + 8px);right:0;width:320px;
                    background:var(--bg-card);border:1px solid var(--border-soft);
                    border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14);
                    z-index:500;overflow:hidden">
          <div style="padding:12px 16px;border-bottom:1px solid var(--border-soft);
                      display:flex;align-items:center;justify-content:space-between">
            <span style="font-size:13px;font-weight:600">Notificaciones</span>
            <span *ngIf="notifications().length"
                  style="font-size:11px;font-weight:700;color:var(--c-danger);
                         background:rgba(239,68,68,.1);padding:2px 8px;border-radius:10px">
              {{ notifications().length }}
            </span>
          </div>

          <div style="max-height:360px;overflow-y:auto">
            <button *ngFor="let n of notifications()"
                    (click)="goNotif(n.route)"
                    style="width:100%;display:flex;align-items:flex-start;gap:10px;
                           padding:12px 16px;background:none;border:none;cursor:pointer;
                           text-align:left;border-bottom:1px solid var(--border-soft);
                           transition:background .1s"
                    onmouseenter="this.style.background='var(--bg-soft)'"
                    onmouseleave="this.style.background='none'">
              <div style="width:32px;height:32px;border-radius:8px;flex-shrink:0;
                          display:grid;place-items:center;margin-top:1px"
                   [style.background]="n.level === 'danger' ? 'rgba(239,68,68,.1)' : 'rgba(245,158,11,.1)'">
                <sigi-icon name="alert" [size]="15"
                           [style.color]="n.level === 'danger' ? 'var(--c-danger)' : '#f59e0b'" />
              </div>
              <div style="flex:1;min-width:0">
                <div style="font-size:13px;font-weight:600;margin-bottom:2px">{{ n.title }}</div>
                <div style="font-size:12px;color:var(--fg-muted);line-height:1.4">{{ n.body }}</div>
              </div>
            </button>

            <div *ngIf="!notifications().length"
                 style="padding:28px 16px;text-align:center;font-size:13px;color:var(--fg-muted)">
              <sigi-icon name="check" style="display:block;margin:0 auto 8px;opacity:.4" />
              Sin notificaciones pendientes
            </div>
          </div>
        </div>
      </div>

      <!-- Logout -->
      <button class="tb-btn" title="Salir" (click)="logout.emit()">
        <sigi-icon name="ext" />
      </button>
    </header>
  `,
})
export class TopbarComponent implements OnInit, OnDestroy {
  @Output() logout = new EventEmitter<void>();

  showSearch    = signal(false);
  showNotifs    = signal(false);
  searching     = signal(false);
  searchQuery   = signal('');
  searchResults = signal<{ products: Product[]; users: UserApiResponse[] }>({
    products: [], users: [],
  });
  notifications = signal<Notification[]>([]);

  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private cachedUsers: UserApiResponse[] = [];

  constructor(
    private router: Router,
    private el: ElementRef,
    private productService: ProductService,
    public auth: AuthService,
    public settings: SettingsService,
  ) {}

  toggleTheme() {
    const next = this.settings.theme() === 'dark' ? 'light' : 'dark';
    this.settings.setTheme(next);
  }

  ngOnInit() {
    // Load low-stock notifications
    this.productService.getLowStock().subscribe({
      next: products => {
        const notifs: Notification[] = products.slice(0, 10).map(p => ({
          id: p.id,
          icon: 'alert',
          title: 'Stock bajo — ' + p.name,
          body: `Quedan ${p.quantity} unidades (mínimo: ${p.minimumStock})`,
          level: p.quantity === 0 ? 'danger' : 'warning',
          route: this.stockRoute(),
        }));
        this.notifications.set(notifs);
      },
      error: () => {},
    });

    // Pre-cache users for admin search
    if (this.auth.role() === 'Administrador') {
      this.auth.getUsers().subscribe({
        next: users => { this.cachedUsers = users; },
        error: () => {},
      });
    }
  }

  ngOnDestroy() {
    if (this.searchTimer) clearTimeout(this.searchTimer);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(e: Event) {
    if (!this.el.nativeElement.contains(e.target)) {
      this.showSearch.set(false);
      this.showNotifs.set(false);
    }
  }

  get crumb(): string {
    const url = this.router.url.split('?')[0];
    return CRUMBS[url] ?? '';
  }

  // ── Search ────────────────────────────────────────────────────────

  onSearchInput(value: string) {
    this.searchQuery.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);

    if (!value.trim() || value.length < 2) {
      this.showSearch.set(false);
      this.searchResults.set({ products: [], users: [] });
      return;
    }

    this.showSearch.set(true);
    this.searching.set(true);
    this.searchTimer = setTimeout(() => this.runSearch(value.trim()), 300);
  }

  onSearchFocus() {
    if (this.searchQuery().length >= 2) this.showSearch.set(true);
  }

  clearSearch() {
    this.searchQuery.set('');
    this.showSearch.set(false);
    this.searchResults.set({ products: [], users: [] });
  }

  private runSearch(q: string) {
    this.productService.getProducts({ name: q, pageSize: 5 }).subscribe({
      next: r => {
        const users = this.auth.role() === 'Administrador'
          ? this.cachedUsers.filter(u =>
              `${u.firstName} ${u.lastName} ${u.username}`.toLowerCase().includes(q.toLowerCase())
            ).slice(0, 4)
          : [];
        this.searchResults.set({ products: r.items, users });
        this.searching.set(false);
      },
      error: () => this.searching.set(false),
    });
  }

  goResult(route: string, _id: string) {
    this.showSearch.set(false);
    this.searchQuery.set('');
    this.searchResults.set({ products: [], users: [] });
    this.router.navigate([route]);
  }

  productRoute(): string {
    const role = this.auth.role();
    if (role === 'OperadorBodega' || role === 'Administrador') return '/bodega/products';
    return '/vendedor/stock';
  }

  stockRoute(): string {
    const role = this.auth.role();
    if (role === 'OperadorBodega' || role === 'Administrador') return '/bodega/low-stock';
    return '/vendedor/stock';
  }

  // ── Notifications ─────────────────────────────────────────────────

  toggleNotifs(e: Event) {
    e.stopPropagation();
    this.showNotifs.update(v => !v);
    this.showSearch.set(false);
  }

  goNotif(route: string) {
    this.showNotifs.set(false);
    this.router.navigate([route]);
  }
}
