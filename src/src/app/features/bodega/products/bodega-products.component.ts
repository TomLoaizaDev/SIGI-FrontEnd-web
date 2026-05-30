import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { CategoryService } from '../../../core/services/category.service';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { Product, Category } from '../../../core/models/product.model';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { MenuTriggerDirective } from '../../../shared/directives/menu-trigger.directive';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'sigi-bodega-products',
  standalone: true,
  imports: [CommonModule, FormsModule, BadgeComponent, IconComponent, ModalComponent, MenuTriggerDirective, CurrencyFormatPipe],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Productos</h1>
          <p class="page-sub">{{ products().length }} productos · {{ categories().length }} categorías</p>
        </div>
        <div class="page-actions">
          <button class="btn secondary"><sigi-icon name="download" /> Exportar</button>
          <button class="btn primary" (click)="openNew()">
            <sigi-icon name="plus" /> Nuevo producto
          </button>
        </div>
      </div>

      <div class="row" style="margin-bottom:16px">
        <div style="flex:1;min-width:220px">
          <div class="input-group">
            <sigi-icon name="search" />
            <input class="input" [ngModel]="q()" (ngModelChange)="setQ($event)" placeholder="Buscar productos…" />
          </div>
        </div>
        <select class="select" [ngModel]="catFilter()" (ngModelChange)="setCat($event)" style="width:200px">
          <option value="">Todas las categorías</option>
          <option *ngFor="let c of categories()" [value]="c.id">{{ c.name }}</option>
        </select>
      </div>

      <div class="card">
        <div class="card-body flush">
          <div class="tbl-wrap">
            <table class="tbl">
              <thead><tr>
                <th (click)="sortBy('name')" class="sortable">
                  Producto <span class="sort-ind">{{ sortIcon('name') }}</span>
                </th>
                <th>Categoría</th>
                <th class="num sortable" (click)="sortBy('price')">
                  Precio <span class="sort-ind">{{ sortIcon('price') }}</span>
                </th>
                <th class="num sortable" (click)="sortBy('quantity')">
                  Stock <span class="sort-ind">{{ sortIcon('quantity') }}</span>
                </th>
                <th class="num">Mínimo</th>
                <th>Estado</th>
                <th></th>
              </tr></thead>
              <tbody>
                <tr *ngFor="let p of pagedFiltered()">
                  <td>
                    <div style="font-weight:500">{{ p.name }}</div>
                    <div class="mono" style="font-size:11px;color:var(--fg-muted)">{{ p.id }}</div>
                  </td>
                  <td><sigi-badge>{{ p.category?.name }}</sigi-badge></td>
                  <td class="num" style="font-weight:500">{{ p.price | sigiCurrency }}</td>
                  <td class="num" [class.stock-low]="p.quantity <= p.minimumStock" style="font-weight:500">{{ p.quantity }}</td>
                  <td class="num" style="color:var(--fg-muted)">{{ p.minimumStock }}</td>
                  <td>
                    <sigi-badge [variant]="p.available ? 'success' : 'danger'" [dot]="true">
                      {{ p.available ? 'Activo' : 'Inactivo' }}
                    </sigi-badge>
                  </td>
                  <td style="width:40px;text-align:right">
                    <button class="btn ghost sm" [sigiMenuTrigger]="prodMenuTpl">
                      <sigi-icon name="more" />
                    </button>
                    <ng-template #prodMenuTpl let-close>
                      <div style="min-width:180px;background:var(--bg-card);
                                  border:1px solid var(--border-soft);border-radius:8px;
                                  box-shadow:0 8px 24px rgba(0,0,0,.14);overflow:hidden">
                        <button (click)="openEdit(p); close()"
                                style="width:100%;display:flex;align-items:center;gap:8px;
                                       padding:9px 14px;font-size:13px;font-weight:500;
                                       background:var(--bg-card);border:none;cursor:pointer;
                                       color:var(--fg);text-align:left;transition:background .12s"
                                onmouseenter="this.style.background='var(--bg-soft)'"
                                onmouseleave="this.style.background='var(--bg-card)'">
                          <sigi-icon name="edit" [size]="14" /> Editar
                        </button>
                        <ng-container *ngIf="isAdmin">
                          <div style="height:1px;background:var(--border-soft)"></div>
                          <button (click)="toggleAvailable(p); close()"
                                  style="width:100%;display:flex;align-items:center;gap:8px;
                                         padding:9px 14px;font-size:13px;font-weight:500;
                                         background:var(--bg-card);border:none;cursor:pointer;
                                         color:var(--fg);text-align:left;transition:background .12s"
                                  onmouseenter="this.style.background='var(--bg-soft)'"
                                  onmouseleave="this.style.background='var(--bg-card)'">
                            <sigi-icon [name]="p.available ? 'x' : 'check'" [size]="14" />
                            {{ p.available ? 'Desactivar' : 'Activar' }}
                          </button>
                          <div style="height:1px;background:var(--border-soft)"></div>
                          <button (click)="delTarget.set(p); close()"
                                  style="width:100%;display:flex;align-items:center;gap:8px;
                                         padding:9px 14px;font-size:13px;font-weight:500;
                                         background:var(--bg-card);border:none;cursor:pointer;
                                         color:var(--c-danger,#ef4444);text-align:left;transition:background .12s"
                                  onmouseenter="this.style.background='var(--bg-soft)'"
                                  onmouseleave="this.style.background='var(--bg-card)'">
                            <sigi-icon name="trash" [size]="14" /> Eliminar
                          </button>
                        </ng-container>
                      </div>
                    </ng-template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div style="padding:10px 16px;display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--border-soft);font-size:12px;color:var(--fg-muted)">
            <span>{{ filtered().length }} de {{ products().length }} productos · Página {{ page() }} de {{ totalPages() }}</span>
            <div style="display:flex;gap:4px">
              <button class="btn ghost sm" [disabled]="page() <= 1" (click)="page.update(p => p - 1)">
                <sigi-icon name="chevL" [size]="13" /> Anterior
              </button>
              <button class="btn ghost sm" [disabled]="page() >= totalPages()" (click)="page.update(p => p + 1)">
                Siguiente <sigi-icon name="chevR" [size]="13" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Product form modal -->
    <sigi-modal [open]="!!formOpen()" [title]="formOpen()?.id ? 'Editar producto' : 'Nuevo producto'"
                [sub]="formOpen()?.id ? 'Editando ' + formOpen()!.name : 'Completa los datos del nuevo producto.'"
                size="lg" (close)="formOpen.set(null)">
      <div class="grid-2">
        <div class="field">
          <label>Nombre</label>
          <input class="input" [(ngModel)]="form.name" placeholder="Ej. Coca-Cola 1.5L"
                 [style.border-color]="formErrors()['name'] ? 'var(--c-danger)' : ''" />
          <span *ngIf="formErrors()['name']" style="font-size:11px;color:var(--c-danger)">{{ formErrors()['name'] }}</span>
        </div>
        <div class="field">
          <label>Categoría</label>
          <select class="select" [(ngModel)]="form.categoryId"
                  [style.border-color]="formErrors()['categoryId'] ? 'var(--c-danger)' : ''">
            <option value="">Selecciona una categoría</option>
            <option *ngFor="let c of categories()" [value]="c.id">{{ c.name }}</option>
          </select>
          <span *ngIf="formErrors()['categoryId']" style="font-size:11px;color:var(--c-danger)">{{ formErrors()['categoryId'] }}</span>
        </div>
        <div class="field">
          <label>Precio unitario</label>
          <input class="input" [(ngModel)]="form.price" placeholder="0.00" type="number" min="0.01" step="0.01"
                 [style.border-color]="formErrors()['price'] ? 'var(--c-danger)' : ''" />
          <span *ngIf="formErrors()['price']" style="font-size:11px;color:var(--c-danger)">{{ formErrors()['price'] }}</span>
        </div>
        <div class="field"><label>Stock inicial</label><input class="input" [(ngModel)]="form.quantity" placeholder="0" type="number" min="0" /></div>
        <div class="field"><label>Stock mínimo</label><input class="input" [(ngModel)]="form.minimumStock" placeholder="5" type="number" min="0" /></div>
        <div class="field"><label>Descripción</label><input class="input" [(ngModel)]="form.description" placeholder="Opcional" /></div>
      </div>
      <div *ngIf="saveError()"
           style="margin-top:10px;padding:9px 12px;background:rgba(239,68,68,.08);
                  border-radius:6px;font-size:12px;color:var(--danger);
                  display:flex;align-items:center;gap:6px">
        <sigi-icon name="alert" [size]="13" /> {{ saveError() }}
      </div>
      <div slot="footer">
        <button class="btn secondary" (click)="formOpen.set(null); formErrors.set({}); saveError.set('')">Cancelar</button>
        <button class="btn primary" (click)="saveProduct()">
          <sigi-icon name="check" /> {{ formOpen()?.id ? 'Guardar cambios' : 'Crear producto' }}
        </button>
      </div>
    </sigi-modal>

    <!-- Delete confirm modal -->
    <sigi-modal [open]="!!delTarget()" title="¿Eliminar producto?"
                [sub]="'Esta acción no se puede deshacer. ' + (delTarget()?.name ?? '') + ' se eliminará del catálogo.'"
                (close)="delTarget.set(null)">
      <div slot="footer">
        <button class="btn secondary" (click)="delTarget.set(null)">Cancelar</button>
        <button class="btn danger" (click)="deleteProduct()"><sigi-icon name="trash" /> Eliminar</button>
      </div>
    </sigi-modal>
  `,
})
export class BodegaProductsComponent implements OnInit {
  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  formOpen  = signal<Partial<Product> | null>(null);
  delTarget = signal<Product | null>(null);
  formErrors = signal<Record<string, string>>({});
  saveError  = signal('');
  q         = signal('');
  catFilter = signal('');
  sort      = signal({ key: 'name', dir: 'asc' });
  page      = signal(1);
  readonly PAGE_SIZE = 100;
  form: any = {};

  get isAdmin() { return this.auth.role() === 'Administrador'; }

  filtered = computed(() => {
    const q   = this.q().toLowerCase();
    const cat = this.catFilter();
    const s   = this.sort();
    let l = this.products().filter(p =>
      (!cat || p.category?.id === cat) &&
      (!q   || p.name.toLowerCase().includes(q))
    );
    l = [...l].sort((a: any, b: any) => {
      const av = a[s.key], bv = b[s.key];
      const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return s.dir === 'asc' ? cmp : -cmp;
    });
    return l;
  });
  pagedFiltered = computed(() =>
    this.filtered().slice((this.page() - 1) * this.PAGE_SIZE, this.page() * this.PAGE_SIZE)
  );
  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.PAGE_SIZE)));

  constructor(
    public router: Router,
    private productService: ProductService,
    private categoryService: CategoryService,
    private toast: ToastService,
    private auth: AuthService,
  ) {}

  ngOnInit() {
    this.productService.getAll().subscribe({ next: p => this.products.set(p), error: () => {} });
    this.categoryService.getAll().subscribe({ next: c => this.categories.set(c), error: () => {} });
  }

  setQ(v: string)   { this.q.set(v);        this.page.set(1); }
  setCat(v: string) { this.catFilter.set(v); this.page.set(1); }

  sortBy(key: string) {
    this.sort.update(s => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }));
    this.page.set(1);
  }
  sortIcon(key: string): string {
    const s = this.sort();
    return s.key === key ? (s.dir === 'asc' ? '↑' : '↓') : '↕';
  }

  openNew() { this.form = { name: '', price: 0, quantity: 0, minimumStock: 5, description: '', categoryId: '' }; this.formErrors.set({}); this.saveError.set(''); this.formOpen.set({}); }
  openEdit(p: Product) { this.form = { ...p, categoryId: p.category?.id }; this.formErrors.set({}); this.saveError.set(''); this.formOpen.set(p); }

  private validateForm(): boolean {
    const errors: Record<string, string> = {};
    if (!this.form.name?.trim()) errors['name'] = 'El nombre es obligatorio.';
    if (!this.form.categoryId) errors['categoryId'] = 'Selecciona una categoría.';
    if (this.form.price == null || Number(this.form.price) <= 0) errors['price'] = 'El precio debe ser mayor a 0.';
    this.formErrors.set(errors);
    return Object.keys(errors).length === 0;
  }

  saveProduct() {
    if (!this.validateForm()) return;
    this.saveError.set('');
    const isEdit = !!this.formOpen()?.id;

    // El backend espera categoryId como campo plano (mapea a Product.CategoryId)
    const { category, ...payload } = this.form as any;  // descarta la propiedad de navegación si existe

    const obs = isEdit
      ? this.productService.update({ ...this.formOpen() as Product, ...payload })
      : this.productService.create(payload);
    obs.subscribe({
      next: p => {
        this.products.update(prev => isEdit ? prev.map(x => x.id === p.id ? p : x) : [p, ...prev]);
        this.formOpen.set(null);
        this.formErrors.set({});
        this.saveError.set('');
        this.toast.show(isEdit ? 'Producto actualizado' : 'Producto creado', 'success');
      },
      error: err => {
        const msg = this.extractApiError(err, isEdit
          ? 'No se pudo actualizar el producto.'
          : 'No se pudo crear el producto.');
        this.saveError.set(msg);
        this.toast.show(msg, 'error');
      },
    });
  }

  toggleAvailable(p: Product) {
    const next = !p.available;
    this.productService.setAvailability(p.id, next).subscribe({
      next: updated => {
        this.products.update(prev => prev.map(x => x.id === updated.id ? updated : x));
        this.toast.show(next ? `"${p.name}" activado` : `"${p.name}" desactivado`, 'success');
      },
      error: err => {
        const msg = this.extractApiError(err, 'No se pudo cambiar el estado del producto.');
        this.toast.show(msg, 'error');
      },
    });
  }

  deleteProduct() {
    const p = this.delTarget();
    if (!p) return;
    this.productService.delete(p.id).subscribe({
      next: () => {
        this.products.update(prev => prev.filter(x => x.id !== p.id));
        this.delTarget.set(null);
        this.toast.show('Producto eliminado', 'success');
      },
      error: err => {
        const msg = this.extractApiError(err, 'No se pudo eliminar el producto.');
        this.delTarget.set(null);
        this.toast.show(msg, 'error');
      },
    });
  }

  /** Extrae el mensaje legible del error HTTP.
   *  El backend devuelve el string directamente como body en errores 4xx/5xx. */
  private extractApiError(err: any, fallback: string): string {
    if (typeof err?.error === 'string' && err.error.trim()) return err.error.trim();
    if (err?.status === 409) return 'Ya existe un producto con ese nombre.';
    if (err?.status === 400) return 'Datos inválidos. Verifica los campos del formulario.';
    if (err?.status === 404) return 'Producto no encontrado.';
    if (err?.status === 401 || err?.status === 403) return 'No tienes permiso para realizar esta acción.';
    if (err?.status === 0)   return 'Sin conexión con el servidor. Verifica tu red.';
    return fallback;
  }
}
