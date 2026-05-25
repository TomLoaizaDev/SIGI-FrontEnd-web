import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: string;
  msg: string;
  kind: 'success' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  toasts = signal<Toast[]>([]);

  show(msg: string, kind: Toast['kind'] = 'success') {
    const id = Math.random().toString(36).slice(2);
    this.toasts.update(t => [...t, { id, msg, kind }]);
    setTimeout(() => this.dismiss(id), 3200);
  }

  dismiss(id: string) {
    this.toasts.update(t => t.filter(x => x.id !== id));
  }
}
