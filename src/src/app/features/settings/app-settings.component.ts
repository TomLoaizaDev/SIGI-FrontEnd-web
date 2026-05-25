import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { SettingsService, CURRENCIES, CurrencyConfig } from '../../core/services/settings.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { BadgeComponent } from '../../shared/components/badge/badge.component';

@Component({
  selector: 'sigi-app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, BadgeComponent],
  template: `
    <div class="page" style="max-width:760px">
      <div class="page-head">
        <div>
          <h1 class="page-title">Configuración</h1>
          <p class="page-sub">Personaliza tu perfil y las preferencias del sistema.</p>
        </div>
      </div>

      <!-- ── Mi perfil ─────────────────────────────────────────────── -->
      <div class="card" style="margin-bottom:20px">
        <div class="card-head">
          <div>
            <h3 class="card-title">Mi perfil</h3>
            <p class="card-sub">Información básica de tu cuenta.</p>
          </div>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px">
            <label class="field">
              <span class="field-label">Nombre</span>
              <input class="input" [ngModel]="firstName()" (ngModelChange)="firstName.set($event)" placeholder="Tu nombre" />
            </label>
            <label class="field">
              <span class="field-label">Apellido</span>
              <input class="input" [ngModel]="lastName()" (ngModelChange)="lastName.set($event)" placeholder="Tu apellido" />
            </label>
            <label class="field">
              <span class="field-label">Usuario</span>
              <input class="input" [value]="username()" readonly style="opacity:.6;cursor:not-allowed" />
            </label>
            <label class="field">
              <span class="field-label">Rol</span>
              <div style="display:flex;align-items:center;height:36px;gap:8px">
                <sigi-badge variant="info">{{ roleLabel() }}</sigi-badge>
              </div>
            </label>
          </div>
          <div style="display:flex;justify-content:flex-end">
            <button class="btn primary" [disabled]="savingProfile()" (click)="saveProfile()">
              <sigi-icon name="check" />
              {{ savingProfile() ? 'Guardando…' : 'Guardar cambios' }}
            </button>
          </div>
        </div>
      </div>

      <!-- ── Cambiar contraseña ─────────────────────────────────────── -->
      <div class="card" style="margin-bottom:20px">
        <div class="card-head">
          <div>
            <h3 class="card-title">Cambiar contraseña</h3>
            <p class="card-sub">Elige una contraseña segura y no la compartas con nadie.</p>
          </div>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px">
            <label class="field">
              <span class="field-label">Nueva contraseña</span>
              <input class="input" type="password" [ngModel]="newPassword()" (ngModelChange)="newPassword.set($event)" placeholder="Mínimo 6 caracteres" />
            </label>
            <label class="field">
              <span class="field-label">Confirmar contraseña</span>
              <input class="input" type="password" [ngModel]="confirmPassword()" (ngModelChange)="confirmPassword.set($event)" placeholder="Repite la contraseña" />
            </label>
          </div>
          <div *ngIf="passwordMismatch()" style="font-size:12px;color:var(--danger);margin-bottom:12px;display:flex;align-items:center;gap:6px">
            <sigi-icon name="alert" [size]="13" /> Las contraseñas no coinciden.
          </div>
          <div style="display:flex;justify-content:flex-end">
            <button class="btn primary"
                    [disabled]="savingPassword() || !newPassword() || passwordMismatch()"
                    (click)="changePassword()">
              <sigi-icon name="key" />
              {{ savingPassword() ? 'Actualizando…' : 'Actualizar contraseña' }}
            </button>
          </div>
        </div>
      </div>

      <!-- ── Apariencia ─────────────────────────────────────────────── -->
      <div class="card" style="margin-bottom:20px">
        <div class="card-head">
          <div>
            <h3 class="card-title">Apariencia</h3>
            <p class="card-sub">Elige el tema visual que prefieras.</p>
          </div>
        </div>
        <div class="card-body">
          <div style="display:flex;gap:12px">
            <!-- Light theme option -->
            <button (click)="setTheme('light')"
                    style="flex:1;border:2px solid var(--border);border-radius:10px;padding:16px;
                           text-align:left;cursor:pointer;background:var(--bg-soft);transition:.15s"
                    [style.border-color]="settings.theme() === 'light' ? 'var(--c1)' : 'var(--border)'">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
                <div style="display:flex;align-items:center;gap:8px">
                  <sigi-icon name="sun" [size]="18" />
                  <span style="font-weight:600;font-size:14px">Modo claro</span>
                </div>
                <div *ngIf="settings.theme() === 'light'"
                     style="width:18px;height:18px;border-radius:50%;background:var(--c1);
                            display:grid;place-items:center">
                  <sigi-icon name="check" [size]="10" style="color:white" />
                </div>
              </div>
              <p style="font-size:12px;color:var(--fg-muted);margin:0">Interfaz en tonos claros.</p>
            </button>

            <!-- Dark theme option -->
            <button (click)="setTheme('dark')"
                    style="flex:1;border:2px solid var(--border);border-radius:10px;padding:16px;
                           text-align:left;cursor:pointer;background:var(--bg-soft);transition:.15s"
                    [style.border-color]="settings.theme() === 'dark' ? 'var(--c1)' : 'var(--border)'">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
                <div style="display:flex;align-items:center;gap:8px">
                  <sigi-icon name="moon" [size]="18" />
                  <span style="font-weight:600;font-size:14px">Modo oscuro</span>
                </div>
                <div *ngIf="settings.theme() === 'dark'"
                     style="width:18px;height:18px;border-radius:50%;background:var(--c1);
                            display:grid;place-items:center">
                  <sigi-icon name="check" [size]="10" style="color:white" />
                </div>
              </div>
              <p style="font-size:12px;color:var(--fg-muted);margin:0">Interfaz en tonos oscuros, ideal para ambientes con poca luz.</p>
            </button>
          </div>
        </div>
      </div>

      <!-- ── Moneda ─────────────────────────────────────────────────── -->
      <div class="card">
        <div class="card-head">
          <div>
            <h3 class="card-title">Formato de moneda</h3>
            <p class="card-sub">Todos los precios se mostrarán con el formato seleccionado.</p>
          </div>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:20px">
            <button *ngFor="let c of currencies"
                    (click)="setCurrency(c)"
                    style="display:flex;align-items:center;justify-content:space-between;
                           padding:14px 16px;border-radius:10px;cursor:pointer;
                           border:2px solid;transition:.15s;text-align:left;background:var(--bg-soft)"
                    [style.border-color]="settings.currency().code === c.code ? 'var(--c1)' : 'var(--border)'">
              <div>
                <div style="font-weight:600;font-size:14px">{{ c.code }}
                  <span style="font-weight:400;color:var(--fg-muted);font-size:12px;margin-left:4px">{{ c.symbol }}</span>
                </div>
                <div style="font-size:12px;color:var(--fg-muted)">{{ c.name }}</div>
              </div>
              <div style="font-size:13px;font-weight:500;color:var(--fg-muted);font-variant-numeric:tabular-nums">
                {{ previewAmount(c) }}
              </div>
            </button>
          </div>

          <!-- Live preview -->
          <div style="border:1px solid var(--border-soft);border-radius:8px;padding:16px;
                      background:var(--bg-soft);display:flex;align-items:center;justify-content:space-between">
            <span style="font-size:13px;color:var(--fg-muted)">Vista previa con precio de ejemplo (42 000):</span>
            <span style="font-size:20px;font-weight:600;font-variant-numeric:tabular-nums">
              {{ settings.formatCurrency(42000) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AppSettingsComponent {
  // ── Profile ──────────────────────────────────────────────────────
  firstName     = signal('');
  lastName      = signal('');
  newPassword   = signal('');
  confirmPassword = signal('');
  savingProfile = signal(false);
  savingPassword = signal(false);

  username  = computed(() => this.auth.user()?.username ?? '');
  roleLabel = computed(() => {
    const r = this.auth.user()?.role;
    if (r === 'Administrador')  return 'Administrador';
    if (r === 'OperadorBodega') return 'Operador de bodega';
    return 'Vendedor';
  });
  passwordMismatch = computed(() =>
    !!this.confirmPassword() && this.newPassword() !== this.confirmPassword()
  );

  // ── Currency ─────────────────────────────────────────────────────
  currencies = CURRENCIES;

  constructor(
    public auth: AuthService,
    public settings: SettingsService,
    private toast: ToastService,
  ) {
    const user = this.auth.user();
    if (user) {
      const parts = user.name.split(' ');
      this.firstName.set(parts[0] ?? '');
      this.lastName.set(parts.slice(1).join(' '));
    }
  }

  // ── Actions ──────────────────────────────────────────────────────

  saveProfile() {
    const user = this.auth.user();
    if (!user) return;
    this.savingProfile.set(true);
    this.auth.updateUser(user.sub, this.firstName(), this.lastName()).subscribe({
      next: () => {
        this.auth.patchLocalName(this.firstName(), this.lastName());
        this.toast.show('Perfil actualizado correctamente.', 'success');
        this.savingProfile.set(false);
      },
      error: () => {
        this.toast.show('Error al guardar el perfil. Intenta de nuevo.', 'error');
        this.savingProfile.set(false);
      },
    });
  }

  changePassword() {
    if (this.passwordMismatch() || !this.newPassword()) return;
    const user = this.auth.user();
    if (!user) return;
    this.savingPassword.set(true);
    this.auth.resetPassword(user.sub, this.newPassword()).subscribe({
      next: () => {
        this.toast.show('Contraseña actualizada correctamente.', 'success');
        this.newPassword.set('');
        this.confirmPassword.set('');
        this.savingPassword.set(false);
      },
      error: () => {
        this.toast.show('Error al cambiar la contraseña. Intenta de nuevo.', 'error');
        this.savingPassword.set(false);
      },
    });
  }

  setTheme(t: 'light' | 'dark') {
    this.settings.setTheme(t);
  }

  setCurrency(c: CurrencyConfig) {
    this.settings.setCurrency(c);
  }

  previewAmount(c: CurrencyConfig): string {
    try {
      return new Intl.NumberFormat(c.locale, {
        style: 'currency', currency: c.code,
        minimumFractionDigits: c.decimals, maximumFractionDigits: c.decimals,
      }).format(42000);
    } catch {
      return `${c.symbol}42000`;
    }
  }
}
