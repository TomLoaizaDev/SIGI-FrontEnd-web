import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ProductService } from '../../../core/services/product.service';
import { StockService } from '../../../core/services/stock.service';
import { CategoryService } from '../../../core/services/category.service';
import { ToastService } from '../../../core/services/toast.service';
import { Product, Category } from '../../../core/models/product.model';
import { StockEntryResponse } from '../../../core/models/stock.model';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

interface CartItem { product: Product; qty: number; }

@Component({
  selector: 'sigi-bodega-entry',
  standalone: true,
  imports: [CommonModule, FormsModule, BadgeComponent, IconComponent, ModalComponent, EmptyStateComponent],
  template: `

    <!-- ── Success view ─────────────────────────────────────────────── -->
    <div class="page" style="max-width:760px" *ngIf="step() === 'success'">
      <div class="page-head">
        <div>
          <h1 class="page-title">Entrada registrada</h1>
          <p class="page-sub">{{ results().length }} producto{{ results().length !== 1 ? 's' : '' }} ingresados a bodega</p>
        </div>
      </div>

      <div class="card">
        <div class="card-body" style="display:flex;flex-direction:column;gap:20px">
          <div style="display:flex;align-items:center;gap:14px">
            <div style="width:48px;height:48px;border-radius:50%;background:var(--success-bg);
                        color:var(--success);display:grid;place-items:center;flex-shrink:0">
              <sigi-icon name="check" [size]="22" />
            </div>
            <div>
              <div style="font-size:16px;font-weight:600">Entrada procesada exitosamente</div>
              <div style="font-size:13px;color:var(--fg-muted)">
                {{ totalResultUnits() }} unidades ingresadas en total
              </div>
            </div>
          </div>

          <table class="tbl">
            <thead><tr>
              <th>Producto</th>
              <th class="num">Stock anterior</th>
              <th class="num">Ingresadas</th>
              <th class="num">Stock nuevo</th>
            </tr></thead>
            <tbody>
              <tr *ngFor="let r of results()">
                <td style="font-weight:500">{{ r.productName }}</td>
                <td class="num" style="color:var(--fg-muted)">{{ r.stockAnterior }}</td>
                <td class="num" style="color:var(--success);font-weight:600">+{{ r.enteredQuantity }}</td>
                <td class="num" style="font-weight:600">{{ r.resultingStock }}</td>
              </tr>
            </tbody>
          </table>

          <div style="display:flex;gap:8px">
            <button class="btn secondary block" (click)="router.navigate(['/bodega/products'])">
              Ver productos
            </button>
            <button class="btn primary block" (click)="reset()">
              <sigi-icon name="plus" /> Nueva entrada
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Form view ─────────────────────────────────────────────────── -->
    <div class="page" style="max-width:1100px" *ngIf="step() === 'form'">
      <div class="page-head">
        <div>
          <h1 class="page-title">Registrar entrada</h1>
          <p class="page-sub">Selecciona uno o más productos e indica las cantidades a ingresar.</p>
        </div>
        <div class="page-actions">
          <button class="btn secondary" (click)="openNewProduct()">
            <sigi-icon name="plus" /> Nuevo producto
          </button>
        </div>
      </div>

      <div class="grid-catalog">

        <!-- Left: product browser -->
        <div class="card">
          <div class="card-head">
            <div>
              <h3 class="card-title">Productos disponibles</h3>
              <p class="card-sub">Haz clic en un producto para agregarlo a la entrada</p>
            </div>
          </div>
          <div style="padding:12px 16px;border-bottom:1px solid var(--border-soft)">
            <div class="input-group">
              <sigi-icon name="search" />
              <input class="input" [ngModel]="q()" (ngModelChange)="setQ($event)" placeholder="Buscar por nombre…" />
            </div>
          </div>
          <div style="max-height:460px;overflow-y:auto">
            <table class="tbl">
              <thead><tr>
                <th>Producto</th><th>Categoría</th><th>Estado</th><th class="num">Stock</th><th></th>
              </tr></thead>
              <tbody>
                <tr *ngFor="let p of pagedFiltered()"
                    (click)="toggleCart(p)"
                    style="cursor:pointer"
                    [style.background]="isInCart(p.id) ? 'var(--bg-active)' : ''">
                  <td>
                    <div style="font-weight:500">{{ p.name }}</div>
                    <div class="mono" style="font-size:11px;color:var(--fg-muted)">{{ p.id.slice(0,8) }}</div>
                  </td>
                  <td><sigi-badge>{{ p.category?.name ?? '—' }}</sigi-badge></td>
                  <td>
                    <sigi-badge [variant]="p.available ? 'success' : 'danger'" [dot]="true">
                      {{ p.available ? 'Activo' : 'Inactivo' }}
                    </sigi-badge>
                  </td>
                  <td class="num" [class.stock-low]="p.quantity <= p.minimumStock">
                    {{ p.quantity }}
                  </td>
                  <td style="width:32px">
                    <sigi-icon *ngIf="isInCart(p.id)" name="check" [size]="14"
                               style="color:var(--success)" />
                  </td>
                </tr>
                <tr *ngIf="!filtered().length">
                  <td colspan="4" style="text-align:center;padding:28px;color:var(--fg-muted)">
                    Sin resultados para "{{ q() }}"
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <!-- Paginación productos -->
          <div style="padding:8px 16px;display:flex;align-items:center;justify-content:space-between;
                      border-top:1px solid var(--border-soft);font-size:12px;color:var(--fg-muted)">
            <span>{{ filtered().length }} productos · Página {{ page() }} de {{ totalPages() }}</span>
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

        <!-- Right: cart -->
        <div class="catalog-side" style="display:flex;flex-direction:column;gap:12px">
          <div class="card">
            <div class="card-head" style="padding-bottom:12px">
              <div>
                <h3 class="card-title">Entrada</h3>
                <p class="card-sub">
                  {{ cart().length }} producto{{ cart().length !== 1 ? 's' : '' }} ·
                  {{ totalUnits() }} unidades
                </p>
              </div>
            </div>

            <div class="card-body" style="padding-top:0">
              <!-- Empty cart -->
              <sigi-empty *ngIf="!cart().length" icon="upload"
                          title="Sin productos"
                          sub="Haz clic en un producto de la lista para agregarlo." />

              <!-- Cart items -->
              <div *ngIf="cart().length" style="display:flex;flex-direction:column;gap:10px">
                <div *ngFor="let item of cart()"
                     style="display:flex;align-items:center;gap:10px;padding:10px 12px;
                            background:var(--bg-soft);border-radius:8px">
                  <div style="flex:1;min-width:0">
                    <div style="font-size:13px;font-weight:600;
                                white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                      {{ item.product.name }}
                    </div>
                    <div style="font-size:11px;color:var(--fg-muted)">
                      Stock actual: {{ item.product.quantity }}
                    </div>
                  </div>

                  <!-- Qty control -->
                  <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
                    <button class="btn ghost sm" style="padding:2px 6px"
                            (click)="decQty(item.product.id)" [disabled]="item.qty <= 1">
                      <sigi-icon name="minus" [size]="12" />
                    </button>
                    <input type="number" [value]="item.qty" min="1"
                           (change)="setQty(item.product.id, +$any($event.target).value)"
                           style="width:48px;text-align:center;border:1px solid var(--border);
                                  border-radius:6px;padding:3px 4px;font-size:13px;font-weight:600;
                                  background:var(--bg);color:var(--fg)" />
                    <button class="btn ghost sm" style="padding:2px 6px"
                            (click)="incQty(item.product.id)">
                      <sigi-icon name="plus" [size]="12" />
                    </button>
                  </div>

                  <!-- Remove -->
                  <button class="btn ghost sm" style="padding:2px 4px;color:var(--c-danger,var(--danger))"
                          (click)="removeFromCart(item.product.id)">
                    <sigi-icon name="x" [size]="13" />
                  </button>
                </div>

                <!-- Summary -->
                <div style="border-top:1px solid var(--border-soft);padding-top:10px;
                            display:flex;flex-direction:column;gap:4px;font-size:13px">
                  <div *ngFor="let item of cart()"
                       style="display:flex;justify-content:space-between">
                    <span style="color:var(--fg-muted);
                                 white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
                                 max-width:180px">{{ item.product.name }}</span>
                    <span style="color:var(--success);font-weight:600;flex-shrink:0">
                      +{{ item.qty }}
                    </span>
                  </div>
                  <div style="display:flex;justify-content:space-between;
                              margin-top:4px;padding-top:8px;
                              border-top:1px solid var(--border-soft);
                              font-size:14px;font-weight:600">
                    <span>Total unidades</span>
                    <span>{{ totalUnits() }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <button class="btn primary block"
                  [disabled]="!cart().length || loading()"
                  (click)="confirm()">
            <sigi-icon name="check" />
            {{ loading() ? 'Procesando…' : 'Confirmar entrada' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ── Modal: nuevo producto ─────────────────────────────────────── -->
    <sigi-modal [open]="newProductOpen()" title="Nuevo producto"
                sub="Crea un producto nuevo y agrégalo a la entrada."
                size="lg" (close)="closeNewProduct()">
      <div class="grid-2">
        <div class="field" style="grid-column:1/-1">
          <label>Nombre</label>
          <input class="input" [(ngModel)]="npForm.name" placeholder="Ej. Arroz Diana 1kg" autocomplete="off" />
          <span *ngIf="npErrors()['name']" style="font-size:11px;color:var(--danger)">
            {{ npErrors()['name'] }}
          </span>
        </div>
        <div class="field">
          <label>Categoría</label>
          <select class="select" [(ngModel)]="npForm.categoryId">
            <option value="">Selecciona…</option>
            <option *ngFor="let c of categories()" [value]="c.id">{{ c.name }}</option>
          </select>
          <span *ngIf="npErrors()['categoryId']" style="font-size:11px;color:var(--danger)">
            {{ npErrors()['categoryId'] }}
          </span>
        </div>
        <div class="field">
          <label>Precio unitario</label>
          <input class="input" type="number" min="0.01" step="0.01"
                 [(ngModel)]="npForm.price" placeholder="0.00" />
          <span *ngIf="npErrors()['price']" style="font-size:11px;color:var(--danger)">
            {{ npErrors()['price'] }}
          </span>
        </div>
        <div class="field">
          <label>Stock mínimo</label>
          <input class="input" type="number" min="0" [(ngModel)]="npForm.minimumStock" placeholder="5" />
        </div>
        <div class="field" style="grid-column:1/-1">
          <label>Descripción <span style="color:var(--fg-muted)">(opcional)</span></label>
          <input class="input" [(ngModel)]="npForm.description" placeholder="Descripción breve del producto" />
        </div>
      </div>
      <div *ngIf="npErrors()['general']"
           style="margin-top:10px;padding:9px 12px;background:rgba(239,68,68,.08);
                  border-radius:6px;font-size:12px;color:var(--danger);
                  display:flex;align-items:center;gap:6px">
        <sigi-icon name="alert" [size]="13" /> {{ npErrors()['general'] }}
      </div>
      <div slot="footer">
        <button class="btn secondary" (click)="closeNewProduct()">Cancelar</button>
        <button class="btn primary" [disabled]="npSaving()" (click)="saveNewProduct()">
          <sigi-icon name="check" /> {{ npSaving() ? 'Creando…' : 'Crear y agregar' }}
        </button>
      </div>
    </sigi-modal>
  `,
})
export class BodegaEntryComponent implements OnInit {
  products   = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  cart       = signal<CartItem[]>([]);
  step       = signal<'form' | 'success'>('form');
  results    = signal<StockEntryResponse[]>([]);
  loading    = signal(false);

  newProductOpen = signal(false);
  npSaving       = signal(false);
  npErrors       = signal<Record<string, string>>({});
  npForm = { name: '', categoryId: '', price: 0, minimumStock: 5, description: '' };

  q    = signal('');
  page = signal(1);
  readonly PAGE_SIZE = 100;

  filtered = computed(() => {
    const q = this.q().toLowerCase();
    return this.products().filter(p =>
      !q || p.name.toLowerCase().includes(q)
    );
  });
  pagedFiltered = computed(() =>
    this.filtered().slice((this.page() - 1) * this.PAGE_SIZE, this.page() * this.PAGE_SIZE)
  );
  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.PAGE_SIZE)));

  totalUnits = computed(() => this.cart().reduce((s, i) => s + i.product.quantity + i.qty, 0));

  totalResultUnits = computed(() => this.results().reduce((s, r) => s + r.enteredQuantity, 0));

  constructor(
    public router: Router,
    private productService: ProductService,
    private stockService: StockService,
    private categoryService: CategoryService,
    private toast: ToastService,
  ) {}

  ngOnInit() {
    this.productService.getAll().subscribe({ next: p => this.products.set(p), error: () => {} });
    this.categoryService.getAll().subscribe({ next: c => this.categories.set(c), error: () => {} });

    // Pre-select from low-stock navigation state
    const state = history.state;
    if (state?.product) {
      const p: Product = state.product;
      const suggestedQty = Math.max(1, (p.minimumStock ?? 5) - (p.quantity ?? 0));
      this.cart.set([{ product: p, qty: suggestedQty }]);
    }
  }

  // ── Cart ───────────────────────────────────────────────────────────

  isInCart(productId: string): boolean {
    return this.cart().some(i => i.product.id === productId);
  }

  toggleCart(p: Product) {
    if (this.isInCart(p.id)) {
      this.removeFromCart(p.id);
    } else {
      this.cart.update(c => [...c, { product: p, qty: 1 }]);
    }
  }

  removeFromCart(productId: string) {
    this.cart.update(c => c.filter(i => i.product.id !== productId));
  }

  setQty(productId: string, qty: number) {
    const v = Math.max(1, isNaN(qty) ? 1 : qty);
    this.cart.update(c => c.map(i => i.product.id === productId ? { ...i, qty: v } : i));
  }

  incQty(productId: string) {
    this.cart.update(c => c.map(i => i.product.id === productId ? { ...i, qty: i.qty + 1 } : i));
  }

  decQty(productId: string) {
    this.cart.update(c => c.map(i =>
      i.product.id === productId ? { ...i, qty: Math.max(1, i.qty - 1) } : i
    ));
  }

  // ── Confirm ───────────────────────────────────────────────────────

  confirm() {
    const items = this.cart();
    if (!items.length) return;
    this.loading.set(true);

    const calls = items.map(i =>
      this.stockService.createEntry({ productId: i.product.id, quantity: i.qty })
    );

    forkJoin(calls).subscribe({
      next: responses => {
        this.results.set(responses);
        this.step.set('success');
        this.loading.set(false);
        this.toast.show(`Entrada registrada: ${responses.length} producto(s)`, 'success');
      },
      error: () => {
        this.loading.set(false);
        this.toast.show('Error al registrar la entrada.', 'error');
      },
    });
  }

  setQ(v: string) { this.q.set(v); this.page.set(1); }

  reset() {
    this.cart.set([]);
    this.results.set([]);
    this.step.set('form');
    this.q.set('');
    this.page.set(1);
  }

  // ── New product modal ─────────────────────────────────────────────

  openNewProduct() {
    this.npForm = { name: '', categoryId: '', price: 0, minimumStock: 5, description: '' };
    this.npErrors.set({});
    this.newProductOpen.set(true);
  }

  closeNewProduct() {
    this.newProductOpen.set(false);
  }

  saveNewProduct() {
    const errors: Record<string, string> = {};
    if (!this.npForm.name.trim())    errors['name']       = 'El nombre es obligatorio.';
    if (!this.npForm.categoryId)     errors['categoryId'] = 'Selecciona una categoría.';
    if (!this.npForm.price || this.npForm.price <= 0) errors['price'] = 'El precio debe ser mayor a 0.';
    this.npErrors.set(errors);
    if (Object.keys(errors).length) return;

    this.npSaving.set(true);
    this.productService.create({
      name: this.npForm.name.trim(),
      categoryId: this.npForm.categoryId,
      price: Number(this.npForm.price),
      minimumStock: Number(this.npForm.minimumStock) || 0,
      description: this.npForm.description.trim(),
      quantity: 0,
    } as any).subscribe({
      next: newProduct => {
        this.products.update(prev => [newProduct, ...prev]);
        this.cart.update(c => [...c, { product: newProduct, qty: 1 }]);
        this.npSaving.set(false);
        this.closeNewProduct();
        this.toast.show(`"${newProduct.name}" creado y agregado a la entrada.`, 'success');
      },
      error: err => {
        this.npSaving.set(false);
        const msg = typeof err?.error === 'string' && err.error.trim()
          ? err.error.trim()
          : err?.status === 409 ? 'Ya existe un producto con ese nombre.'
          : err?.status === 400 ? 'Datos inválidos. Verifica los campos.'
          : err?.status === 0   ? 'Sin conexión con el servidor.'
          : 'No se pudo crear el producto.';
        this.npErrors.update(e => ({ ...e, general: msg }));
        this.toast.show(msg, 'error');
      },
    });
  }
}
