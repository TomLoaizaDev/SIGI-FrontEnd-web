import { Component, signal, computed } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { SettingsService } from '../../core/services/settings.service';
import { SidebarComponent } from './sidebar/sidebar.component';
import { TopbarComponent } from './topbar/topbar.component';
import { ToastComponent } from '../../shared/components/toast/toast.component';

@Component({
  selector: 'sigi-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, TopbarComponent, ToastComponent],
  template: `
    <div class="app" [attr.data-collapsed]="collapsed()">
      <sigi-sidebar [role]="role()!" [collapsed]="collapsed()" (toggle)="collapsed.set(!collapsed())" />
      <sigi-topbar (logout)="auth.logout()" />
      <main class="main">
        <router-outlet />
      </main>
    </div>
    <sigi-toast />
  `,
})
export class ShellComponent {
  collapsed = signal(false);
  role = computed(() => this.auth.role());

  constructor(public auth: AuthService, settings: SettingsService) {
    settings.applyStoredTheme();
  }
}
