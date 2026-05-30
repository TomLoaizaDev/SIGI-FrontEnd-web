import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { SaleService } from '../../../core/services/sale.service';
import { ToastService } from '../../../core/services/toast.service';
import { Product } from '../../../core/models/product.model';
import { SaleTransactionResponse } from '../../../core/models/sale.model';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { StepperComponent } from '../../../shared/components/stepper/stepper.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';

interface CartItem extends Product { qty: number; }

@Component({
  selector: 'sigi-vendedor-sell',
  standalone: true,
  imports: [CommonModule, FormsModule, BadgeComponent, IconComponent, StepperComponent, EmptyStateComponent, CurrencyFormatPipe],
  template: `
    <!-- Success screen -->
    <div class="page" style="max-width:820px" *ngIf="step() === 'success' && confirmed() as tx">
      <div class="page-head">
        <div>
          <h1 class="page-title">Venta registrada</h1>
          <p class="page-sub">Folio {{ tx.transactionId.slice(0,8).toUpperCase() }} · {{ tx.totalItems }} productos · {{ tx.totalQuantity }} unidades</p>
        </div>
      </div>
      <div class="card">
        <div class="card-body" style="display:flex;flex-direction:column;gap:18px;align-items:stretch;padding:16px">
          <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
            <div style="width:56px;height:56px;border-radius:50%;background:var(--success-bg);color:var(--success);display:grid;place-items:center">
              <sigi-icon name="check" [size]="24" />
            </div>
            <div style="text-align:center">
              <div style="font-size:22px;font-weight:600;font-variant-numeric:tabular-nums">{{ tx.totalAmount | sigiCurrency }}</div>
              <div style="color:var(--fg-muted);font-size:13px">Total facturado</div>
            </div>
          </div>
          <div style="border:1px solid var(--border);border-radius:8px;overflow:hidden">
            <table class="tbl">
              <thead><tr><th>Producto</th><th class="num">Precio</th><th class="num">Cant.</th><th class="num">Subtotal</th></tr></thead>
              <tbody>
                <tr *ngFor="let it of tx.items">
                  <td style="font-weight:500">{{ it.productName }}</td>
                  <td class="num">{{ it.unitPrice | sigiCurrency }}</td>
                  <td class="num">{{ it.quantity }}</td>
                  <td class="num" style="font-weight:600">{{ it.subTotal | sigiCurrency }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div style="display:flex;gap:8px;width:100%">
            <button class="btn secondary block" (click)="router.navigate(['/vendedor/history'])">Ver historial</button>
            <button class="btn primary block" (click)="resetCart()">
              <sigi-icon name="plus" /> Nueva venta
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Cart screen -->
    <div class="page" style="max-width:1240px" *ngIf="step() === 'cart'">
      <div class="page-head">
        <div>
          <h1 class="page-title">Registrar venta</h1>
          <p class="page-sub">Agrega productos al carrito y confirma la venta.</p>
        </div>
        <div class="page-actions">
          <button *ngIf="items().length" class="btn ghost" (click)="clearCart()">
            <sigi-icon name="trash" /> Vaciar carrito
          </button>
        </div>
      </div>

      <div class="grid-catalog">
        <!-- Catalog -->
        <div class="card">
          <div class="card-head">
            <div>
              <h3 class="card-title">Catálogo</h3>
              <p class="card-sub">{{ filtered().length }} productos disponibles</p>
            </div>
          </div>
          <div style="padding:14px 18px;border-bottom:1px solid var(--border-soft);display:flex;gap:8px">
            <div style="flex:1">
              <div class="input-group">
                <sigi-icon name="search" />
                <input class="input" [ngModel]="q()" (ngModelChange)="setQ($event)" placeholder="Buscar productos…" />
              </div>
            </div>
            <select class="select" [ngModel]="catFilter()" (ngModelChange)="setCat($event)" style="width:180px">
              <option value="">Todas las categorías</option>
              <option *ngFor="let c of categories()" [value]="c">{{ c }}</option>
            </select>
          </div>
          <div style="max-height:520px;overflow:auto">
            <table class="tbl">
              <thead><tr>
                <th>Producto</th><th>Categoría</th><th class="num">Precio</th><th class="num">Stock</th><th></th>
              </tr></thead>
              <tbody>
                <tr *ngFor="let p of pagedProducts()" (click)="addItem(p)" style="cursor:pointer"
                    [style.background]="inCart(p) ? 'var(--bg-active)' : ''">
                  <td>
                    <div style="font-weight:500">{{ p.name }}</div>
                    <div class="mono" style="font-size:11px;color:var(--fg-muted)">{{ p.id }}</div>
                  </td>
                  <td><sigi-badge>{{ p.category?.name }}</sigi-badge></td>
                  <td class="num" style="font-weight:500">{{ p.price | sigiCurrency }}</td>
                  <td class="num" [class.stock-low]="p.quantity <= p.minimumStock">{{ p.quantity }}</td>
                  <td>
                    <ng-container *ngIf="cartQty(p) as qty; else addBtn">
                      <sigi-badge variant="success" [dot]="true">En carrito · {{ qty }}</sigi-badge>
                    </ng-container>
                    <ng-template #addBtn>
                      <button class="btn ghost sm" (click)="addItem(p);$event.stopPropagation()">
                        <sigi-icon name="plus" /> Agregar
                      </button>
                    </ng-template>
                  </td>
                </tr>
                <tr *ngIf="!filtered().length">
                  <td colspan="5"><sigi-empty title="Sin resultados" sub="Prueba con otro nombre." /></td>
                </tr>
              </tbody>
            </table>
          </div>
          <!-- Paginación catálogo -->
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

        <!-- Cart -->
        <div class="card catalog-side">
          <div class="card-head">
            <div>
              <h3 class="card-title">Carrito</h3>
              <p class="card-sub">{{ items().length ? items().length + ' productos · ' + totalUnits() + ' unidades' : 'Aún no has agregado productos' }}</p>
            </div>
          </div>
          <div class="card-body flush">
            <sigi-empty *ngIf="!items().length" icon="cart" title="Carrito vacío"
                         sub="Toca un producto del catálogo para agregarlo." />

            <ng-container *ngIf="items().length">
              <div style="max-height:460px;overflow:auto">
                <div *ngFor="let it of items()" style="display:flex;flex-direction:column;gap:8px;
                     padding:12px 16px;border-bottom:1px solid var(--border-soft)">
                  <div style="display:flex;align-items:flex-start;gap:10px">
                    <div style="flex:1;min-width:0">
                      <div style="font-weight:500;font-size:13px">{{ it.name }}</div>
                      <div style="font-size:11px;color:var(--fg-muted)">{{ it.price | sigiCurrency }} c/u · stock {{ it.quantity }}</div>
                    </div>
                    <button (click)="removeItem(it.id)" style="appearance:none;border:0;background:transparent;
                            color:var(--fg-muted);cursor:pointer;width:24px;height:24px;border-radius:4px;display:grid;place-items:center">
                      <sigi-icon name="x" [size]="14" />
                    </button>
                  </div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                    <sigi-stepper [value]="it.qty" [min]="1" [max]="it.quantity" (valueChange)="setQty(it.id, $event)" />
                    <div style="font-weight:600;font-size:15px;font-variant-numeric:tabular-nums">{{ it.price * it.qty | sigiCurrency }}</div>
                  </div>
                  <div *ngIf="it.qty > it.quantity" style="font-size:11px;color:var(--danger);display:flex;align-items:center;gap:4px">
                    <sigi-icon name="alert" [size]="11" /> Solo hay {{ it.quantity }} unidades disponibles.
                  </div>
                </div>
              </div>

              <div style="padding:16px;background:var(--bg-elev);border-top:1px solid var(--border);display:flex;flex-direction:column;gap:10px">
                <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--fg-muted)">
                  <span>{{ items().length }} productos · {{ totalUnits() }} unidades</span>
                  <span style="font-variant-numeric:tabular-nums">{{ subtotal() | sigiCurrency }}</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;
                     padding-top:10px;border-top:1px solid var(--border-soft)">
                  <span style="font-size:14px;font-weight:500">Total a cobrar</span>
                  <span style="font-size:22px;font-weight:600;font-variant-numeric:tabular-nums">{{ subtotal() | sigiCurrency }}</span>
                </div>
                <button class="btn primary lg block" [disabled]="anyOverStock() || loading()" (click)="confirm()">
                  <sigi-icon name="check" />
                  {{ loading() ? 'Procesando…' : 'Confirmar venta' }}
                </button>
              </div>
            </ng-container>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class VendedorSellComponent implements OnInit {
  products = signal<Product[]>([]);
  items = signal<CartItem[]>([]);
  step = signal<'cart' | 'success'>('cart');
  confirmed = signal<SaleTransactionResponse | null>(null);
  loading = signal(false);
  q         = signal('');
  catFilter = signal('');
  page      = signal(1);
  readonly PAGE_SIZE = 100;

  categories = computed(() => [...new Set(this.products().map(p => p.category?.name).filter(Boolean) as string[])]);
  filtered   = computed(() => {
    const q   = this.q().toLowerCase();
    const cat = this.catFilter();
    return this.products().filter(p =>
      p.available &&
      p.quantity > 0 &&
      (!cat || p.category?.name === cat) &&
      (!q   || p.name.toLowerCase().includes(q))
    );
  });
  pagedProducts = computed(() =>
    this.filtered().slice((this.page() - 1) * this.PAGE_SIZE, this.page() * this.PAGE_SIZE)
  );
  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.PAGE_SIZE)));
  subtotal = computed(() => this.items().reduce((s, it) => s + it.price * it.qty, 0));
  totalUnits = computed(() => this.items().reduce((s, it) => s + it.qty, 0));
  anyOverStock = computed(() => this.items().some(it => it.qty > it.quantity));

  constructor(
    public router: Router,
    private productService: ProductService,
    private saleService: SaleService,
    private toast: ToastService,
  ) {}

  ngOnInit() {
    this.productService.getAll().subscribe({ next: p => this.products.set(p), error: () => {} });

    const state = history.state;
    if (state?.product) this.addItem(state.product);
  }

  inCart(p: Product): boolean { return this.items().some(it => it.id === p.id); }
  cartQty(p: Product): number | null { return this.items().find(it => it.id === p.id)?.qty ?? null; }

  addItem(p: Product) {
    this.items.update(prev => {
      const found = prev.find(it => it.id === p.id);
      if (found) {
        if (found.qty >= p.quantity) {
          this.toast.show(`Solo hay ${p.quantity} unidades de ${p.name}`, 'error');
          return prev;
        }
        return prev.map(it => it.id === p.id ? { ...it, qty: it.qty + 1 } : it);
      }
      return [...prev, { ...p, qty: 1 }];
    });
  }

  setQty(id: string, qty: number) {
    this.items.update(prev => prev.map(it => it.id === id ? { ...it, qty } : it));
  }

  removeItem(id: string) {
    this.items.update(prev => prev.filter(it => it.id !== id));
  }

  clearCart() { this.items.set([]); }

  confirm() {
    if (!this.items().length || this.anyOverStock()) return;
    this.loading.set(true);
    this.saleService.createSale({ items: this.items().map(it => ({ productId: it.id, quantity: it.qty })) }).subscribe({
      next: tx => {
        this.confirmed.set(tx);
        this.step.set('success');
        this.loading.set(false);
        this.toast.show(`Venta registrada (${tx.totalItems} productos)`, 'success');
      },
      error: (e) => {
        this.loading.set(false);
        this.toast.show(e.status === 422 ? 'Stock insuficiente para completar la venta.' : 'Error al registrar la venta.', 'error');
      },
    });
  }

  setQ(v: string)   { this.q.set(v);        this.page.set(1); }
  setCat(v: string) { this.catFilter.set(v); this.page.set(1); }

  resetCart() {
    this.items.set([]);
    this.confirmed.set(null);
    this.step.set('cart');
    this.q.set('');
    this.catFilter.set('');
    this.page.set(1);
  }
}
