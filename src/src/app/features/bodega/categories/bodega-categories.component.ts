import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../../core/services/category.service';
import { ToastService } from '../../../core/services/toast.service';
import { Category } from '../../../core/models/product.model';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { MenuTriggerDirective } from '../../../shared/directives/menu-trigger.directive';

@Component({
  selector: 'sigi-bodega-categories',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, ModalComponent, MenuTriggerDirective],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Categorías</h1>
          <p class="page-sub">Organiza los productos del catálogo.</p>
        </div>
        <div class="page-actions">
          <button class="btn primary" (click)="openNew.set(true)">
            <sigi-icon name="plus" /> Nueva categoría
          </button>
        </div>
      </div>

      <div class="grid-3">
        <div *ngFor="let c of categories()" class="card"
             style="padding:16px;display:flex;flex-direction:column;gap:10px">
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:36px;height:36px;border-radius:8px;background:var(--bg-soft);
                        display:grid;place-items:center;flex-shrink:0">
              <sigi-icon name="tag" />
            </div>
            <div style="flex:1;min-width:0">
              <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ c.name }}</div>
              <div class="mono" style="font-size:11px;color:var(--fg-muted)">{{ c.id.slice(0, 8) }}</div>
            </div>

            <!-- Trigger del menú contextual -->
            <button class="btn ghost sm" [sigiMenuTrigger]="menuTpl">
              <sigi-icon name="more" />
            </button>

            <!-- Panel del menú — se renderiza en cdk-overlay-container -->
            <ng-template #menuTpl let-close>
              <div style="min-width:150px;background:var(--bg-card);
                          border:1px solid var(--border-soft);border-radius:8px;
                          box-shadow:0 8px 24px rgba(0,0,0,.14);overflow:hidden">
                <button (click)="startEdit(c); close()"
                        style="width:100%;display:flex;align-items:center;gap:8px;
                               padding:9px 14px;font-size:13px;font-weight:500;
                               background:var(--bg-card);border:none;cursor:pointer;
                               color:var(--fg);text-align:left;transition:background .12s"
                        onmouseenter="this.style.background='var(--bg-soft)'"
                        onmouseleave="this.style.background='var(--bg-card)'">
                  <sigi-icon name="edit" [size]="14" /> Editar nombre
                </button>
                <div style="height:1px;background:var(--border-soft)"></div>
                <button (click)="startDelete(c); close()"
                        style="width:100%;display:flex;align-items:center;gap:8px;
                               padding:9px 14px;font-size:13px;font-weight:500;
                               background:var(--bg-card);border:none;cursor:pointer;
                               color:var(--c-danger);text-align:left;transition:background .12s"
                        onmouseenter="this.style.background='var(--bg-soft)'"
                        onmouseleave="this.style.background='var(--bg-card)'">
                  <sigi-icon name="trash" [size]="14" /> Eliminar
                </button>
              </div>
            </ng-template>
          </div>
        </div>

        <div *ngIf="!categories().length"
             style="grid-column:1/-1;padding:40px;text-align:center;color:var(--fg-muted)">
          Sin categorías creadas aún.
        </div>
      </div>
    </div>

    <!-- Modal: nueva categoría -->
    <sigi-modal [open]="openNew()" title="Nueva categoría"
                sub="Crea una nueva categoría para organizar productos."
                (close)="closeNew()">
      <div class="field">
        <label>Nombre</label>
        <input class="input" [(ngModel)]="newName"
               placeholder="Ej. Frutas y verduras" (keyup.enter)="createCategory()" />
      </div>
      <div slot="footer">
        <button class="btn secondary" (click)="closeNew()">Cancelar</button>
        <button class="btn primary" [disabled]="saving()" (click)="createCategory()">
          {{ saving() ? 'Creando…' : 'Crear' }}
        </button>
      </div>
    </sigi-modal>

    <!-- Modal: editar categoría -->
    <sigi-modal [open]="!!editTarget()" title="Editar categoría"
                [sub]="'Renombrando: ' + (editTarget()?.name ?? '')"
                (close)="editTarget.set(null)">
      <div class="field">
        <label>Nombre</label>
        <input class="input" [(ngModel)]="editName"
               placeholder="Nuevo nombre" (keyup.enter)="saveEdit()" />
      </div>
      <div slot="footer">
        <button class="btn secondary" (click)="editTarget.set(null)">Cancelar</button>
        <button class="btn primary" [disabled]="saving()" (click)="saveEdit()">
          {{ saving() ? 'Guardando…' : 'Guardar cambios' }}
        </button>
      </div>
    </sigi-modal>

    <!-- Modal: confirmar eliminación -->
    <sigi-modal [open]="!!deleteTarget()" title="¿Eliminar categoría?"
                [sub]="'Se eliminará «' + (deleteTarget()?.name ?? '') + '» del catálogo. Esta acción no se puede deshacer.'"
                (close)="deleteTarget.set(null)">
      <div slot="footer">
        <button class="btn secondary" (click)="deleteTarget.set(null)">Cancelar</button>
        <button class="btn danger" [disabled]="saving()" (click)="confirmDelete()">
          <sigi-icon name="trash" /> {{ saving() ? 'Eliminando…' : 'Eliminar' }}
        </button>
      </div>
    </sigi-modal>
  `,
})
export class BodegaCategoriesComponent implements OnInit {
  categories   = signal<Category[]>([]);
  editTarget   = signal<Category | null>(null);
  deleteTarget = signal<Category | null>(null);
  openNew      = signal(false);
  saving       = signal(false);
  newName      = '';
  editName     = '';

  constructor(private categoryService: CategoryService, private toast: ToastService) {}

  ngOnInit() {
    this.categoryService.getAll().subscribe({
      next: c => this.categories.set(c),
      error: () => {},
    });
  }

  startEdit(c: Category) {
    this.editName = c.name;
    this.editTarget.set(c);
  }

  startDelete(c: Category) {
    this.deleteTarget.set(c);
  }

  closeNew() {
    this.openNew.set(false);
    this.newName = '';
  }

  createCategory() {
    if (!this.newName.trim()) return;
    this.saving.set(true);
    this.categoryService.create(this.newName.trim()).subscribe({
      next: c => {
        this.categories.update(prev => [...prev, c]);
        this.closeNew();
        this.saving.set(false);
        this.toast.show('Categoría creada', 'success');
      },
      error: () => {
        this.saving.set(false);
        this.toast.show('Error al crear la categoría.', 'error');
      },
    });
  }

  saveEdit() {
    const target = this.editTarget();
    if (!target || !this.editName.trim()) return;
    if (this.editName.trim() === target.name) { this.editTarget.set(null); return; }
    this.saving.set(true);
    this.categoryService.update(target.id, this.editName.trim()).subscribe({
      next: updated => {
        this.categories.update(prev => prev.map(c => c.id === updated.id ? updated : c));
        this.editTarget.set(null);
        this.saving.set(false);
        this.toast.show('Categoría actualizada', 'success');
      },
      error: () => {
        this.saving.set(false);
        this.toast.show('Error al actualizar la categoría.', 'error');
      },
    });
  }

  confirmDelete() {
    const target = this.deleteTarget();
    if (!target) return;
    this.saving.set(true);
    this.categoryService.delete(target.id).subscribe({
      next: () => {
        this.categories.update(prev => prev.filter(c => c.id !== target.id));
        this.deleteTarget.set(null);
        this.saving.set(false);
        this.toast.show('Categoría eliminada', 'success');
      },
      error: () => {
        this.saving.set(false);
        this.toast.show('Error al eliminar la categoría.', 'error');
      },
    });
  }
}
