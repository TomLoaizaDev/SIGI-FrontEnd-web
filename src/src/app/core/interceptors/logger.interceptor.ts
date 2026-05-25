import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { tap } from 'rxjs/operators';

export const loggerInterceptor: HttpInterceptorFn = (req, next) => {
  const body = req.body != null ? JSON.stringify(req.body) : '(sin body)';
  const label = `[${req.url}]-[${req.method}]-[${body}]`;

  console.log(`%c⬆ ${label}`, 'color:#6366f1;font-weight:600');

  const start = performance.now();

  return next(req).pipe(
    tap({
      next: event => {
        if (event instanceof HttpResponse) {
          const ms = (performance.now() - start).toFixed(0);
          console.log(
            `%c⬇ ${label} → ${event.status} (${ms}ms)`,
            'color:#16a34a;font-weight:600',
          );
        }
      },
      error: err => {
        const ms = (performance.now() - start).toFixed(0);
        console.error(
          `%c✖ ${label} → ${err.status ?? 0} (${ms}ms)`,
          'color:#dc2626;font-weight:600',
          err.error ?? '',
        );
      },
    }),
  );
};
