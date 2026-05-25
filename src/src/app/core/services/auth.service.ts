import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { AuthUser, LoginRequest, LoginResponse, RegisterRequest, RoleResponse, UserApiResponse, UserRole } from '../models/auth.model';
import { environment } from '../../../environments/environment';

const DEV_USERS: Record<string, AuthUser> = {
  'seller:seller': { name: 'Luis Méndez',  username: 'seller', role: 'Vendedor',       sub: 'dev-seller' },
  'bodega:bodega': { name: 'Carla Pinzón', username: 'bodega', role: 'OperadorBodega', sub: 'dev-bodega' },
  'admin:admin':   { name: 'Andrea Rojas', username: 'admin',  role: 'Administrador',  sub: 'dev-admin'  },
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'sigi_token';
  private readonly USER_KEY  = 'sigi_user';

  private _user = signal<AuthUser | null>(this.loadUser());
  private _token = signal<string | null>(localStorage.getItem(this.TOKEN_KEY));

  readonly user = this._user.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());
  readonly role = computed(() => this._user()?.role ?? null);

  constructor(private http: HttpClient, private router: Router) {}

  devUser(username: string, password: string): AuthUser | null {
    return DEV_USERS[`${username}:${password}`] ?? null;
  }

  loginDev(user: AuthUser): void {
    const fakeToken = `dev.${btoa(JSON.stringify(user))}.bypass`;
    localStorage.setItem(this.TOKEN_KEY, fakeToken);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this._token.set(fakeToken);
    this._user.set(user);
  }

  login(req: LoginRequest) {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/Auth/Login`, req).pipe(
      tap(res => {
        localStorage.setItem(this.TOKEN_KEY, res.token);
        this._token.set(res.token);
        const user: AuthUser = {
          name: `${res.user.firstName} ${res.user.lastName}`.trim() || res.user.username,
          username: res.user.username,
          role: this.extractRole(res.user.roles),
          sub: res.user.id,
        };
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        this._user.set(user);
      })
    );
  }

  getUsers() {
    return this.http.get<UserApiResponse[]>(`${environment.apiUrl}/Auth/Users`);
  }

  register(req: RegisterRequest) {
    return this.http.post<UserApiResponse>(`${environment.apiUrl}/Auth/Register`, req);
  }

  getRoles() {
    return this.http.get<RoleResponse[]>(`${environment.apiUrl}/Auth/Roles`);
  }

  assignRole(userId: string, roleId: string) {
    return this.http.post(`${environment.apiUrl}/Auth/AssignRole/${userId}/Roles/${roleId}`, {});
  }

  removeRole(userId: string, roleId: string) {
    return this.http.delete(`${environment.apiUrl}/Auth/RemoveRole/${userId}/Roles/${roleId}`);
  }

  updateUser(userId: string, firstName: string, lastName: string) {
    return this.http.put<UserApiResponse>(`${environment.apiUrl}/Auth/UpdateUser`, { id: userId, firstName, lastName });
  }

  resetPassword(userId: string, newPassword: string) {
    return this.http.put(`${environment.apiUrl}/Auth/ChangePassword`, { userId, newPassword });
  }

  /** Updates the cached user name after a profile save (no API call). */
  patchLocalName(firstName: string, lastName: string) {
    const newName = `${firstName} ${lastName}`.trim();
    this._user.update(u => u ? { ...u, name: newName } : u);
    const raw = localStorage.getItem(this.USER_KEY);
    if (raw) {
      try {
        const u = JSON.parse(raw);
        localStorage.setItem(this.USER_KEY, JSON.stringify({ ...u, name: newName }));
      } catch { /* ignore */ }
    }
  }

  logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/login']);
  }

  private parseJwt(token: string): AuthUser {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const roles: string[] = payload.roles ?? payload.realm_access?.roles ?? [];
      const role = this.extractRole(roles);
      return {
        name: payload.name ?? payload.preferred_username ?? 'Usuario',
        username: payload.preferred_username ?? payload.sub,
        role,
        sub: payload.sub,
      };
    } catch {
      return { name: 'Usuario', username: 'usuario', role: 'Vendedor', sub: '' };
    }
  }

  private extractRole(roles: string[]): UserRole {
    if (roles.includes('Administrador')) return 'Administrador';
    if (roles.includes('OperadorBodega')) return 'OperadorBodega';
    return 'Vendedor';
  }

  private loadUser(): AuthUser | null {
    const raw = localStorage.getItem(this.USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  defaultRoute(): string {
    switch (this.role()) {
      case 'Administrador':  return '/admin/dashboard';
      case 'OperadorBodega': return '/bodega/dashboard';
      default:               return '/vendedor/dashboard';
    }
  }
}
