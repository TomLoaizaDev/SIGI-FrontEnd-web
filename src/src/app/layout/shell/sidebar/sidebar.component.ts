import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../../core/models/auth.model';

interface NavItem { id: string; label: string; icon: string; route: string; countKey?: string; }
interface NavGroup { section: string; items: NavItem[]; }

const NAV: Record<UserRole, NavGroup[]> = {
  Vendedor: [
    { section: 'Operación', items: [
      { id: 'v-dash',  label: 'Inicio',          icon: 'home',    route: '/vendedor/dashboard' },
      { id: 'v-sell',  label: 'Nueva venta',      icon: 'cart',    route: '/vendedor/sell' },
      { id: 'v-stock', label: 'Consultar stock',  icon: 'package', route: '/vendedor/stock' },
      { id: 'v-hist',  label: 'Mis ventas',       icon: 'receipt', route: '/vendedor/history' },
    ]},
    { section: 'Personal', items: [
      { id: 'v-set', label: 'Configuración', icon: 'settings', route: '/vendedor/settings' },
    ]},
  ],
  OperadorBodega: [
    { section: 'Operación', items: [
      { id: 'b-dash',  label: 'Inicio',            icon: 'home',    route: '/bodega/dashboard' },
      { id: 'b-entry', label: 'Registrar entrada', icon: 'upload',  route: '/bodega/entry' },
      { id: 'b-low',   label: 'Stock bajo',        icon: 'alert',   route: '/bodega/low-stock', countKey: 'lowStock' },
    ]},
    { section: 'Catálogo', items: [
      { id: 'b-prods', label: 'Productos',   icon: 'package', route: '/bodega/products' },
      { id: 'b-cats',  label: 'Categorías',  icon: 'tag',     route: '/bodega/categories' },
    ]},
    { section: 'Personal', items: [
      { id: 'b-set', label: 'Configuración', icon: 'settings', route: '/bodega/settings' },
    ]},
  ],
  Administrador: [
    { section: 'Resumen', items: [
      { id: 'a-dash', label: 'Dashboard', icon: 'chart', route: '/admin/dashboard' },
    ]},
    { section: 'Operación', items: [
      { id: 'b-prods', label: 'Productos',   icon: 'package', route: '/bodega/products' },
      { id: 'b-cats',  label: 'Categorías',  icon: 'tag',     route: '/bodega/categories' },
      { id: 'b-entry', label: 'Entradas',    icon: 'upload',  route: '/bodega/entry' },
      { id: 'v-sell',  label: 'Ventas',      icon: 'cart',    route: '/vendedor/sell' },
      { id: 'b-low',   label: 'Stock bajo',  icon: 'alert',   route: '/bodega/low-stock', countKey: 'lowStock' },
    ]},
    { section: 'Administración', items: [
      { id: 'a-users', label: 'Usuarios',      icon: 'users',   route: '/admin/users' },
      { id: 'a-txns',  label: 'Transacciones', icon: 'receipt', route: '/admin/transactions' },
      { id: 'a-rep',   label: 'Reportes',      icon: 'file',    route: '/admin/reports' },
    ]},
    { section: 'Personal', items: [
      { id: 'a-set', label: 'Configuración', icon: 'settings', route: '/admin/settings' },
    ]},
  ],
};

const ROLE_LABEL: Record<UserRole, string> = {
  Vendedor: 'Vendedor',
  OperadorBodega: 'Operador de bodega',
  Administrador: 'Administrador',
};

@Component({
  selector: 'sigi-sidebar',
  standalone: true,
  imports: [CommonModule, IconComponent, AvatarComponent],
  template: `
    <aside class="sidebar">
      <div class="sb-head">
        <div class="sigi-logo">
          <div class="sigi-mark"><span></span></div>
          <div *ngIf="!collapsed" class="sigi-word">SIGI</div>
        </div>
        <button class="sb-collapse-btn" (click)="toggle.emit()" [title]="collapsed ? 'Expandir' : 'Contraer'">
          <sigi-icon [name]="collapsed ? 'chevR' : 'chevL'" [size]="14" />
        </button>
      </div>

      <div *ngIf="!collapsed" class="sb-role-pill">
        <span class="dot"></span>
        <span>Sesión activa como</span>
        <b style="margin-left:auto">{{ roleLabel }}</b>
      </div>

      <nav class="sb-nav">
        <ng-container *ngFor="let g of groups">
          <div *ngIf="!collapsed" class="sb-section">{{ g.section }}</div>
          <button *ngFor="let it of g.items"
                  class="sb-link" [class.active]="isActive(it.route)"
                  (click)="navigate(it.route)" [title]="it.label">
            <sigi-icon [name]="it.icon" />
            <span class="lbl">{{ it.label }}</span>
          </button>
        </ng-container>
      </nav>

      <div class="sb-foot">
        <div class="sb-user">
          <sigi-avatar [name]="userName" />
          <div class="meta">
            <div class="name">{{ userName }}</div>
            <div class="role">{{ roleLabel }}</div>
          </div>
        </div>
      </div>
    </aside>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  @Input() role!: UserRole;
  @Input() collapsed = false;
  @Output() toggle = new EventEmitter<void>();

  constructor(private router: Router, public auth: AuthService) {}

  get groups(): NavGroup[] { return NAV[this.role] ?? []; }
  get roleLabel(): string { return ROLE_LABEL[this.role] ?? ''; }
  get userName(): string { return this.auth.user()?.name ?? 'Usuario'; }

  isActive(route: string): boolean {
    return this.router.url.startsWith(route);
  }

  navigate(route: string) { this.router.navigate([route]); }
}
