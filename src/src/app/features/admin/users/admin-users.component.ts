import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserApiResponse, RegisterRequest, RoleResponse, UserRole } from '../../../core/models/auth.model';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { MenuTriggerDirective } from '../../../shared/directives/menu-trigger.directive';

@Component({
  selector: 'sigi-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, KpiCardComponent, BadgeComponent, IconComponent, AvatarComponent, EmptyStateComponent, ModalComponent, MenuTriggerDirective],
  template: `
    <div class="page">
      <div class="page-head">
        <div><h1 class="page-title">Usuarios</h1><p class="page-sub">Gestiona accesos y roles del sistema.</p></div>
        <div class="page-actions">
          <button class="btn primary" (click)="openCreateModal()">
            <sigi-icon name="plus" /> Nuevo usuario
          </button>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:16px">
        <sigi-kpi label="Usuarios totales" icon="users" [value]="users().length || '—'" />
        <sigi-kpi label="Activos" [value]="activeCount() || '—'" deltaLabel="cuentas activas" />
        <sigi-kpi label="Administradores" [value]="adminCount() || '—'" />
      </div>

      <div class="row" style="margin-bottom:16px">
        <div style="flex:1;min-width:220px">
          <div class="input-group">
            <sigi-icon name="search" />
            <input class="input" [ngModel]="q()" (ngModelChange)="q.set($event)" placeholder="Buscar usuarios…" />
          </div>
        </div>
        <select class="select" [ngModel]="roleFilter()" (ngModelChange)="roleFilter.set($event)" style="width:200px">
          <option value="">Todos los roles</option>
          <option value="Administrador">Administrador</option>
          <option value="OperadorBodega">OperadorBodega</option>
          <option value="Vendedor">Vendedor</option>
        </select>
      </div>

      <div class="card">
        <div class="card-body flush">
          <ng-container *ngIf="!loading(); else spinner">
            <div *ngIf="filtered().length; else emptyState" class="tbl-wrap">
              <table class="tbl">
                <thead><tr>
                  <th>Usuario</th><th>Roles</th><th>Estado</th><th>Creado</th><th></th>
                </tr></thead>
                <tbody>
                  <tr *ngFor="let u of filtered()">
                    <td>
                      <div style="display:flex;align-items:center;gap:10px">
                        <sigi-avatar [name]="fullName(u)" />
                        <div>
                          <div style="font-weight:500">{{ fullName(u) }}</div>
                          <div class="mono" style="font-size:11px;color:var(--fg-muted)">&#64;{{ u.username }}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style="display:flex;gap:4px;flex-wrap:wrap">
                        <ng-container *ngIf="u.roles.length; else noRole">
                          <sigi-badge *ngFor="let r of u.roles">{{ r === 'OperadorBodega' ? 'Op. Bodega' : r }}</sigi-badge>
                        </ng-container>
                        <ng-template #noRole>
                          <sigi-badge>Sin rol</sigi-badge>
                        </ng-template>
                      </div>
                    </td>
                    <td>
                      <sigi-badge [variant]="u.isActive ? 'success' : 'danger'" [dot]="true">
                        {{ u.isActive ? 'Activo' : 'Inactivo' }}
                      </sigi-badge>
                    </td>
                    <td style="color:var(--fg-muted)">{{ u.createdAt | date:'dd/MM/yyyy' }}</td>
                    <td style="width:40px;text-align:right">
                      <!-- Trigger CDK -->
                      <button class="btn ghost sm" [sigiMenuTrigger]="userMenuTpl">
                        <sigi-icon name="more" />
                      </button>

                      <!-- Panel — se renderiza en cdk-overlay-container -->
                      <ng-template #userMenuTpl let-close>
                        <div style="min-width:190px;background:var(--bg-card);
                                    border:1px solid var(--border-soft);border-radius:8px;
                                    box-shadow:0 8px 24px rgba(0,0,0,.14);overflow:hidden">
                          <button (click)="openEditModal(u); close()"
                                  style="width:100%;display:flex;align-items:center;gap:8px;
                                         padding:9px 14px;font-size:13px;font-weight:500;
                                         background:var(--bg-card);border:none;cursor:pointer;
                                         color:var(--fg);text-align:left;transition:background .12s"
                                  onmouseenter="this.style.background='var(--bg-soft)'"
                                  onmouseleave="this.style.background='var(--bg-card)'">
                            <sigi-icon name="edit" [size]="14" /> Editar
                          </button>
                          <div style="height:1px;background:var(--border-soft)"></div>
                          <button (click)="openResetModal(u); close()"
                                  style="width:100%;display:flex;align-items:center;gap:8px;
                                         padding:9px 14px;font-size:13px;font-weight:500;
                                         background:var(--bg-card);border:none;cursor:pointer;
                                         color:var(--fg);text-align:left;transition:background .12s"
                                  onmouseenter="this.style.background='var(--bg-soft)'"
                                  onmouseleave="this.style.background='var(--bg-card)'">
                            <sigi-icon name="key" [size]="14" /> Reiniciar contraseña
                          </button>
                          <div style="height:1px;background:var(--border-soft)"></div>
                          <button (click)="openRoleModal(u); close()"
                                  style="width:100%;display:flex;align-items:center;gap:8px;
                                         padding:9px 14px;font-size:13px;font-weight:500;
                                         background:var(--bg-card);border:none;cursor:pointer;
                                         color:var(--fg);text-align:left;transition:background .12s"
                                  onmouseenter="this.style.background='var(--bg-soft)'"
                                  onmouseleave="this.style.background='var(--bg-card)'">
                            <sigi-icon name="shield" [size]="14" /> Modificar rol
                          </button>
                        </div>
                      </ng-template>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #emptyState>
              <sigi-empty icon="users" title="Sin usuarios"
                          sub="No hay usuarios registrados en el sistema." />
            </ng-template>
          </ng-container>
          <ng-template #spinner>
            <div style="padding:40px;text-align:center;color:var(--fg-muted)">Cargando…</div>
          </ng-template>
        </div>
      </div>
    </div>

    <!-- Modal: crear usuario -->
    <sigi-modal [open]="createOpen()" title="Nuevo usuario"
                sub="Crea una cuenta y asigna un rol al nuevo usuario."
                size="lg" (close)="closeCreateModal()">
      <div class="grid-2">
        <div class="field">
          <label>Nombre</label>
          <input class="input" [(ngModel)]="createForm.firstName" placeholder="Juan" autocomplete="off" />
        </div>
        <div class="field">
          <label>Apellido</label>
          <input class="input" [(ngModel)]="createForm.lastName" placeholder="Pérez" autocomplete="off" />
        </div>
        <div class="field">
          <label>Usuario</label>
          <input class="input" [(ngModel)]="createForm.username" placeholder="jperez" autocomplete="off" />
        </div>
        <div class="field">
          <label>Contraseña</label>
          <input class="input" [(ngModel)]="createForm.password" type="password"
                 placeholder="Mínimo 8 caracteres" autocomplete="new-password" />
        </div>
        <div class="field" style="grid-column:1/-1">
          <label>Rol inicial</label>
          <select class="select" [(ngModel)]="createForm.role">
            <option value="Vendedor">Vendedor</option>
            <option value="OperadorBodega">Op. Bodega</option>
            <option value="Administrador">Administrador</option>
          </select>
        </div>
      </div>
      <div *ngIf="modalError()"
           style="margin-top:10px;padding:8px 12px;background:rgba(239,68,68,.08);
                  border-radius:6px;font-size:12px;color:var(--c-danger)">
        {{ modalError() }}
      </div>
      <div slot="footer">
        <button class="btn secondary" (click)="closeCreateModal()">Cancelar</button>
        <button class="btn primary" [disabled]="saving()" (click)="createUser()">
          <sigi-icon name="check" /> {{ saving() ? 'Creando…' : 'Crear usuario' }}
        </button>
      </div>
    </sigi-modal>

    <!-- Modal: editar usuario -->
    <sigi-modal [open]="!!editTarget()" title="Editar usuario"
                [sub]="'Modificando datos de @' + (editTarget()?.username ?? '')"
                (close)="editTarget.set(null)">
      <div class="grid-2">
        <div class="field">
          <label>Nombre</label>
          <input class="input" [(ngModel)]="editForm.firstName" placeholder="Juan" autocomplete="off" />
        </div>
        <div class="field">
          <label>Apellido</label>
          <input class="input" [(ngModel)]="editForm.lastName" placeholder="Pérez" autocomplete="off" />
        </div>
      </div>
      <div *ngIf="modalError()"
           style="margin-top:10px;padding:8px 12px;background:rgba(239,68,68,.08);
                  border-radius:6px;font-size:12px;color:var(--c-danger)">
        {{ modalError() }}
      </div>
      <div slot="footer">
        <button class="btn secondary" (click)="editTarget.set(null)">Cancelar</button>
        <button class="btn primary" [disabled]="saving()" (click)="saveEdit()">
          {{ saving() ? 'Guardando…' : 'Guardar cambios' }}
        </button>
      </div>
    </sigi-modal>

    <!-- Modal: reiniciar contraseña -->
    <sigi-modal [open]="!!resetTarget()" title="Reiniciar contraseña"
                [sub]="'Nueva contraseña para @' + (resetTarget()?.username ?? '')"
                (close)="resetTarget.set(null)">
      <div class="field">
        <label>Nueva contraseña</label>
        <input class="input" [(ngModel)]="newPassword" type="password"
               placeholder="Mínimo 8 caracteres" autocomplete="new-password" />
      </div>
      <div *ngIf="modalError()"
           style="margin-top:10px;padding:8px 12px;background:rgba(239,68,68,.08);
                  border-radius:6px;font-size:12px;color:var(--c-danger)">
        {{ modalError() }}
      </div>
      <div slot="footer">
        <button class="btn secondary" (click)="resetTarget.set(null)">Cancelar</button>
        <button class="btn primary" [disabled]="saving()" (click)="saveReset()">
          {{ saving() ? 'Guardando…' : 'Reiniciar' }}
        </button>
      </div>
    </sigi-modal>

    <!-- Modal: modificar roles -->
    <sigi-modal [open]="!!roleTarget()" title="Modificar roles"
                [sub]="'Roles de @' + (roleTarget()?.username ?? '') + ' · selecciona uno o más'"
                (close)="roleTarget.set(null)">
      <div *ngIf="rolesLoading()"
           style="padding:20px;text-align:center;font-size:13px;color:var(--fg-muted)">
        Cargando roles…
      </div>
      <div *ngIf="!rolesLoading()" style="display:flex;flex-direction:column;gap:10px">
        <label *ngFor="let r of availableRoles()"
               style="display:flex;align-items:center;gap:10px;cursor:pointer;
                      padding:10px 12px;border-radius:8px;border:1px solid var(--border-soft);
                      transition:background .12s"
               [style.background]="selectedRoleIds().has(r.id) ? 'var(--bg-soft)' : 'transparent'">
          <input type="checkbox"
                 [checked]="selectedRoleIds().has(r.id)"
                 (change)="toggleRole(r.id)"
                 style="width:16px;height:16px;accent-color:var(--c-primary);cursor:pointer" />
          <div>
            <div style="font-size:13px;font-weight:600">{{ r.name === 'OperadorBodega' ? 'Operador Bodega' : r.name }}</div>
          </div>
        </label>
        <div *ngIf="!availableRoles().length"
             style="padding:12px;text-align:center;font-size:13px;color:var(--fg-muted)">
          No se pudieron cargar los roles.
        </div>
      </div>
      <div *ngIf="modalError()"
           style="margin-top:10px;padding:8px 12px;background:rgba(239,68,68,.08);
                  border-radius:6px;font-size:12px;color:var(--c-danger)">
        {{ modalError() }}
      </div>
      <div slot="footer">
        <button class="btn secondary" (click)="roleTarget.set(null)">Cancelar</button>
        <button class="btn primary" [disabled]="saving() || rolesLoading()" (click)="saveRoles()">
          {{ saving() ? 'Guardando…' : 'Guardar roles' }}
        </button>
      </div>
    </sigi-modal>
  `,
})
export class AdminUsersComponent implements OnInit {
  users      = signal<UserApiResponse[]>([]);
  loading    = signal(false);
  saving     = signal(false);
  modalError = signal('');
  createOpen = signal(false);
  editTarget     = signal<UserApiResponse | null>(null);
  resetTarget    = signal<UserApiResponse | null>(null);
  roleTarget     = signal<UserApiResponse | null>(null);

  availableRoles  = signal<RoleResponse[]>([]);
  selectedRoleIds = signal<Set<string>>(new Set());
  rolesLoading    = signal(false);

  q          = signal('');
  roleFilter = signal('');
  createForm = { firstName: '', lastName: '', username: '', password: '', role: 'Vendedor' as UserRole };
  editForm   = { firstName: '', lastName: '' };
  newPassword = '';

  activeCount = computed(() => this.users().filter(u => u.isActive).length);
  adminCount  = computed(() => this.users().filter(u => u.roles.includes('Administrador')).length);
  filtered    = computed(() => {
    const q    = this.q().toLowerCase();
    const role = this.roleFilter();
    return this.users().filter(u => {
      const name = (this.fullName(u) + u.username).toLowerCase();
      return (!q || name.includes(q)) && (!role || u.roles.includes(role));
    });
  });

  constructor(private auth: AuthService, private toast: ToastService) {}

  ngOnInit() { this.loadUsers(); }

  fullName(u: UserApiResponse): string {
    return `${u.firstName} ${u.lastName}`.trim() || u.username;
  }

  // ── Create ─────────────────────────────────────────────────────────

  openCreateModal() {
    this.createForm = { firstName: '', lastName: '', username: '', password: '', role: 'Vendedor' };
    this.modalError.set('');
    this.createOpen.set(true);
  }

  closeCreateModal() {
    this.createOpen.set(false);
    this.modalError.set('');
  }

  createUser() {
    const { firstName, lastName, username, password, role } = this.createForm;
    if (!firstName.trim() || !lastName.trim() || !username.trim() || !password.trim()) {
      this.modalError.set('Todos los campos son obligatorios.');
      return;
    }
    if (password.length < 8) {
      this.modalError.set('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    this.saving.set(true);
    this.modalError.set('');

    const req: RegisterRequest = { username, password, firstName, lastName };

    this.auth.register(req).subscribe({
      next: newUser => {
        this.auth.getRoles().subscribe({
          next: roles => {
            const roleObj = roles.find(r => r.name === role);
            if (!roleObj) {
              this.saving.set(false);
              this.closeCreateModal();
              this.toast.show('Usuario creado. Asigna el rol manualmente.', 'info');
              this.loadUsers();
              return;
            }
            this.auth.assignRole(newUser.id, roleObj.id).subscribe({
              next: () => {
                this.saving.set(false);
                this.closeCreateModal();
                this.toast.show('Usuario creado correctamente.', 'success');
                this.loadUsers();
              },
              error: () => {
                this.saving.set(false);
                this.closeCreateModal();
                this.toast.show('Usuario creado pero sin rol asignado.', 'info');
                this.loadUsers();
              },
            });
          },
          error: () => {
            this.saving.set(false);
            this.closeCreateModal();
            this.toast.show('Usuario creado pero sin rol asignado.', 'info');
            this.loadUsers();
          },
        });
      },
      error: err => {
        this.saving.set(false);
        if (err.status === 409) {
          this.modalError.set('El nombre de usuario ya está en uso.');
        } else {
          this.modalError.set('Error al crear el usuario. Intenta de nuevo.');
        }
      },
    });
  }

  // ── Edit ───────────────────────────────────────────────────────────

  openEditModal(u: UserApiResponse) {
    this.editForm = { firstName: u.firstName, lastName: u.lastName };
    this.modalError.set('');
    this.editTarget.set(u);
  }

  saveEdit() {
    const target = this.editTarget();
    if (!target) return;
    if (!this.editForm.firstName.trim() || !this.editForm.lastName.trim()) {
      this.modalError.set('Nombre y apellido son obligatorios.');
      return;
    }
    this.saving.set(true);
    this.modalError.set('');
    this.auth.updateUser(target.id, this.editForm.firstName.trim(), this.editForm.lastName.trim()).subscribe({
      next: updated => {
        this.users.update(prev => prev.map(u => u.id === updated.id ? updated : u));
        this.editTarget.set(null);
        this.saving.set(false);
        this.toast.show('Usuario actualizado.', 'success');
      },
      error: () => {
        this.saving.set(false);
        this.modalError.set('Error al actualizar el usuario.');
      },
    });
  }

  // ── Reset password ─────────────────────────────────────────────────

  openResetModal(u: UserApiResponse) {
    this.newPassword = '';
    this.modalError.set('');
    this.resetTarget.set(u);
  }

  saveReset() {
    const target = this.resetTarget();
    if (!target) return;
    if (this.newPassword.length < 8) {
      this.modalError.set('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    this.saving.set(true);
    this.modalError.set('');
    this.auth.resetPassword(target.id, this.newPassword).subscribe({
      next: () => {
        this.resetTarget.set(null);
        this.saving.set(false);
        this.toast.show('Contraseña reiniciada correctamente.', 'success');
      },
      error: () => {
        this.saving.set(false);
        this.modalError.set('Error al reiniciar la contraseña.');
      },
    });
  }

  // ── Roles ──────────────────────────────────────────────────────────

  openRoleModal(u: UserApiResponse) {
    this.modalError.set('');
    this.roleTarget.set(u);
    this.rolesLoading.set(true);
    this.auth.getRoles().subscribe({
      next: roles => {
        this.availableRoles.set(roles);
        const currentIds = new Set(
          roles.filter(r => u.roles.includes(r.name)).map(r => r.id)
        );
        this.selectedRoleIds.set(currentIds);
        this.rolesLoading.set(false);
      },
      error: () => {
        this.rolesLoading.set(false);
        this.availableRoles.set([]);
      },
    });
  }

  toggleRole(roleId: string) {
    const current = new Set(this.selectedRoleIds());
    if (current.has(roleId)) {
      current.delete(roleId);
    } else {
      current.add(roleId);
    }
    this.selectedRoleIds.set(current);
  }

  saveRoles() {
    const target = this.roleTarget();
    if (!target) return;

    const allRoles = this.availableRoles();
    const currentIds = new Set(
      allRoles.filter(r => target.roles.includes(r.name)).map(r => r.id)
    );
    const newIds = this.selectedRoleIds();

    const toAdd    = [...newIds].filter(id => !currentIds.has(id));
    const toRemove = [...currentIds].filter(id => !newIds.has(id));

    if (!toAdd.length && !toRemove.length) {
      this.roleTarget.set(null);
      return;
    }

    this.saving.set(true);
    this.modalError.set('');

    const addCalls    = toAdd.map(id => this.auth.assignRole(target.id, id));
    const removeCalls = toRemove.map(id => this.auth.removeRole(target.id, id));
    const allCalls    = [...addCalls, ...removeCalls];

    forkJoin(allCalls.length ? allCalls : [of(null)]).subscribe({
      next: () => {
        this.saving.set(false);
        this.roleTarget.set(null);
        this.toast.show('Roles actualizados correctamente.', 'success');
        this.loadUsers();
      },
      error: () => {
        this.saving.set(false);
        this.modalError.set('Error al actualizar los roles.');
      },
    });
  }

  // ── Data ───────────────────────────────────────────────────────────

  private loadUsers() {
    this.loading.set(true);
    this.auth.getUsers().subscribe({
      next: users => { this.users.set(users); this.loading.set(false); },
      error: () => { this.loading.set(false); },
    });
  }
}
