import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'sigi-login',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="login-bg">
      <div class="login-card">
        <div class="login-brand">
          <div class="sigi-logo">
            <div class="sigi-mark"><span></span></div>
            <div class="sigi-word">SIGI</div>
          </div>
          <p class="login-tag">Sistema Integral de Gestión de Inventario</p>
        </div>

        <form class="login-form" (ngSubmit)="submit()">
          <div class="field">
            <label>Usuario</label>
            <div class="input-group">
              <sigi-icon name="user" />
              <input class="input" [(ngModel)]="username" name="username"
                     placeholder="Ej. arojas" autocomplete="username" autofocus
                     [class.invalid]="err && !username.trim()" />
            </div>
          </div>

          <div class="field">
            <label>Contraseña</label>
            <div class="input-group">
              <sigi-icon name="ext" />
              <input class="input" [(ngModel)]="password" name="password"
                     type="password" placeholder="••••••••" autocomplete="current-password"
                     [class.invalid]="err && !password.trim()" />
            </div>
          </div>

          <div *ngIf="err" class="login-err">
            <sigi-icon name="alert" [size]="14" />
            <span>{{ err }}</span>
          </div>

          <button class="btn primary lg block" type="submit" [disabled]="loading()">
            <span *ngIf="loading()">Verificando…</span>
            <ng-container *ngIf="!loading()">
              Ingresar
              <sigi-icon name="arrow" />
            </ng-container>
          </button>
        </form>

        <div class="login-dev">
          <div class="dev-title"><sigi-icon name="info" [size]="12" /> Accesos de prueba</div>
          <div class="dev-list">
            <button type="button" class="dev-chip" (click)="fillDev('seller','seller')">seller / seller<span class="dev-role">Vendedor</span></button>
            <button type="button" class="dev-chip" (click)="fillDev('bodega','bodega')">bodega / bodega<span class="dev-role">Bodega</span></button>
            <button type="button" class="dev-chip" (click)="fillDev('admin','admin')">admin / admin<span class="dev-role">Admin</span></button>
          </div>
        </div>

        <div class="login-foot">
          <span>¿Problemas para acceder?</span>
          <a href="#">Contactar al administrador</a>
        </div>
      </div>

      <div class="login-aside">
        <div class="login-hero">
          <div class="login-hero-inner">
            <div class="sigi-logo" style="transform:scale(2.5);margin-bottom:40px">
              <div class="sigi-mark"><span></span></div>
              <div class="sigi-word">SIGI</div>
            </div>
            <p style="color:var(--fg-muted);font-size:var(--text-md);max-width:280px;text-align:center;line-height:1.6">
              Gestiona tu inventario de manera inteligente y eficiente
            </p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-bg {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 1fr 1fr;
      background: var(--bg);
    }
    .login-card {
      padding: 56px 64px;
      display: flex; flex-direction: column;
      gap: 32px; justify-content: center;
      max-width: 520px; width: 100%; margin-left: auto;
    }
    .login-brand { display: flex; flex-direction: column; gap: 14px; }
    .login-tag { color: var(--fg-muted); font-size: var(--text-md); margin: 0; }
    .login-form { display: flex; flex-direction: column; gap: 16px; }
    .login-err {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 12px;
      background: var(--danger-bg); color: var(--danger);
      border: 1px solid var(--danger-border); border-radius: var(--r-md);
      font-size: var(--text-md);
    }
    .login-dev {
      padding: 12px 14px;
      background: var(--bg-soft);
      border: 1px solid var(--border-soft);
      border-radius: var(--r-md);
      display: flex; flex-direction: column; gap: 8px;
    }
    .dev-title {
      display: flex; align-items: center; gap: 5px;
      font-size: 11px; font-weight: 600; color: var(--fg-muted);
      text-transform: uppercase; letter-spacing: .06em;
    }
    .dev-list { display: flex; gap: 6px; flex-wrap: wrap; }
    .dev-chip {
      display: flex; align-items: center; gap: 6px;
      padding: 4px 10px; border-radius: 99px; cursor: pointer;
      border: 1px solid var(--border); background: var(--bg);
      font-size: 12px; font-family: var(--font-mono); color: var(--fg);
      transition: background 100ms, border-color 100ms;
      &:hover { background: var(--bg-elev); border-color: var(--border-strong); }
    }
    .dev-role {
      font-size: 10px; font-family: var(--font-sans);
      color: var(--fg-muted); font-weight: 500;
      padding: 1px 5px; border-radius: 4px;
      background: var(--bg-soft); border: 1px solid var(--border-soft);
    }
    .login-foot {
      display: flex; gap: 6px; align-items: center;
      font-size: var(--text-sm); color: var(--fg-muted);
      padding-top: 8px; border-top: 1px solid var(--border-soft);
      a { color: var(--fg); text-decoration: underline; text-decoration-color: var(--border-strong); text-underline-offset: 3px; }
    }
    .login-aside {
      background: var(--bg-elev);
      border-left: 1px solid var(--border);
      display: flex; align-items: stretch; justify-content: stretch;
    }
    .login-hero {
      flex: 1; width: 100%;
      display: flex; align-items: center; justify-content: center;
    }
    .login-hero-inner { display: flex; flex-direction: column; align-items: center; gap: 24px; }
    @media (max-width: 920px) {
      .login-bg { grid-template-columns: 1fr; }
      .login-aside { display: none; }
      .login-card { padding: 40px 24px; margin: 0 auto; }
    }
  `],
})
export class LoginComponent {
  username = '';
  password = '';
  err: string | null = null;
  loading = signal(false);

  constructor(private auth: AuthService, private router: Router) {}

  fillDev(user: string, pass: string) {
    this.username = user;
    this.password = pass;
    this.err = null;
  }

  submit() {
    this.err = null;
    if (!this.username.trim() || !this.password.trim()) {
      this.err = 'Ingresa usuario y contraseña.';
      return;
    }

    const devUser = this.auth.devUser(this.username.trim(), this.password.trim());
    if (devUser) {
      this.auth.loginDev(devUser);
      this.router.navigate([this.auth.defaultRoute()]);
      return;
    }

    this.loading.set(true);
    this.auth.login({ username: this.username, password: this.password }).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate([this.auth.defaultRoute()]);
      },
      error: (e) => {
        this.loading.set(false);
        this.err = e.status === 401 ? 'Credenciales incorrectas.'
                 : e.status === 403 ? 'Usuario inactivo o sin acceso.'
                 : 'Error de conexión. Intenta de nuevo.';
      },
    });
  }
}
